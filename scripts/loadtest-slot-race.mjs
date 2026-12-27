#!/usr/bin/env node
/**
 * Slot-race concurrency load test (T01 + Blueprint §14.4 p95 < 2s latency target).
 *
 * Usage:
 *   node scripts/loadtest-slot-race.mjs --mock            # Run against in-memory mock transport
 *   API_BASE_URL=https://app.staging.laundrymoe.id \
 *     CONCURRENCY=30 node scripts/loadtest-slot-race.mjs  # Run against live staging API
 */
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { performance } from 'node:perf_hooks'
import { ApiError, createLaundryMoeClient } from '../packages/api-client/src/client.ts'
import { createMockTransport } from '../packages/api-client/src/mockTransport.ts'

const useMock = process.argv.includes('--mock') || !process.env.API_BASE_URL
const concurrency = Number(process.env.CONCURRENCY ?? 25)
const p95BudgetMs = Number(process.env.P95_BUDGET_MS ?? 2000)

function createNodeCookieJarFetch() {
  const cookies = new Map()
  return async (url, init = {}) => {
    const headers = new Headers(init.headers ?? {})
    if (cookies.size > 0) {
      headers.set('Cookie', [...cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; '))
    }
    const res = await globalThis.fetch(url, { ...init, headers })
    const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : []
    for (const raw of setCookies) {
      const pair = raw.split(';', 1)[0]
      const eq = pair.indexOf('=')
      if (eq > 0) {
        const name = pair.slice(0, eq).trim()
        const val = pair.slice(eq + 1).trim()
        if (val === '') cookies.delete(name)
        else cookies.set(name, val)
      }
    }
    return res
  }
}

function resolveOtpCode() {
  if (process.env.LOADTEST_OTP_CODE) return process.env.LOADTEST_OTP_CODE
  if (process.env.LOADTEST_OTP_DOCKER_CONTAINER) {
    const logs = execSync(`docker logs --tail 30 ${process.env.LOADTEST_OTP_DOCKER_CONTAINER}`, {
      encoding: 'utf8',
    })
    const matches = [...logs.matchAll(/"code":"(\d{6})"/g)]
    if (matches.length > 0) return matches[matches.length - 1][1]
  }
  return '123456'
}

function percentile(sorted, p) {
  if (!sorted.length) return 0
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)
  return sorted[idx]
}

async function run() {
  const fetcher = useMock ? createMockTransport().fetcher : createNodeCookieJarFetch()
  const baseUrl = useMock ? '' : process.env.API_BASE_URL

  const client = createLaundryMoeClient({ baseUrl, fetcher })

  // Authenticate customer & create verified pinned address
  const otp = await client.requestCustomerOtp({
    channel: process.env.LOADTEST_OTP_CHANNEL === 'email' ? 'email' : 'whatsapp',
    destination: process.env.LOADTEST_DEST ?? '+6281234567890',
  })
  await client.verifyCustomerOtp({
    challengeId: otp.challengeId,
    code: resolveOtpCode(),
    name: 'Loadtest Customer',
  })

  const addr = await client.createAddress({
    label: 'Loadtest Pin',
    addressLine: 'Tegalsari, Surabaya',
    recipientName: 'Loadtest Customer',
    recipientPhone: '081234567890',
    location: { lat: -7.2654, lng: 112.7425 },
  })

  const branches = await client.listPublicBranches()
  assert.ok(branches.length > 0, 'At least one active branch is required')
  const branch = branches.find((b) => b.code === 'SBY-PUSAT') ?? branches[0]
  const catalog = await client.getCatalog(branch.id)
  const slots = await client.listSlots(branch.id)
  const targetSlot = slots.find((s) => s.available && s.maxStops - s.reservedStops > 0)
  assert.ok(targetSlot, 'No available pickup slot found for loadtest')

  const policyVersionId = process.env.LOADTEST_POLICY_VERSION_ID ?? (useMock ? '01900000-0000-7000-8000-000000000100' : undefined)
  const remainingStops = targetSlot.maxStops - targetSlot.reservedStops
  const latencies = []
  let succeeded = 0
  let capacityConflicts = 0
  let unexpectedErrors = 0

  await Promise.all(
    Array.from({ length: concurrency }, async (_, i) => {
      const t0 = performance.now()
      try {
        await client.createOrder(
          {
            pickupAddressId: addr.id,
            pickupSlotId: targetSlot.id,
            requestedLines: [{ serviceId: catalog[0].id, estimatedQty: 3 }],
            bagCount: 1,
            pickupHandoverMode: 'direct',
            returnMethod: 'delivery',
            ...(policyVersionId ? { acceptedPolicyVersionId: policyVersionId } : {}),
          },
          `loadtest-race-${Date.now()}-${i}`,
        )
        succeeded++
      } catch (err) {
        if (err instanceof ApiError && err.status === 409 && err.code === 'SLOT_CAPACITY_EXCEEDED') {
          capacityConflicts++
        } else {
          unexpectedErrors++
          console.error(`Request #${i} unexpected failure:`, err)
        }
      } finally {
        latencies.push(performance.now() - t0)
      }
    }),
  )

  latencies.sort((a, b) => a - b)
  const p50 = percentile(latencies, 50).toFixed(2)
  const p95 = percentile(latencies, 95).toFixed(2)
  const p99 = percentile(latencies, 99).toFixed(2)

  console.log(
    `Slot-race loadtest (${useMock ? 'mock' : baseUrl}): concurrency=${concurrency}, slotRemaining=${remainingStops}, ` +
      `succeeded=${succeeded}, 409_capacity=${capacityConflicts}, unexpected=${unexpectedErrors}, ` +
      `p50=${p50}ms, p95=${p95}ms, p99=${p99}ms`,
  )

  assert.equal(unexpectedErrors, 0, 'Expected zero 5xx or unexpected errors')
  assert.equal(succeeded, Math.min(concurrency, remainingStops), 'T01 violation: oversell or under-allocation detected')
  assert.equal(capacityConflicts, Math.max(0, concurrency - remainingStops), 'Remaining requests must fail cleanly with 409 SLOT_CAPACITY_EXCEEDED')
  assert.ok(Number(p95) < p95BudgetMs, `p95 latency ${p95}ms exceeded budget ${p95BudgetMs}ms`)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
