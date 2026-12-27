import assert from 'node:assert/strict'
import test from 'node:test'
import { ApiError, createLaundryMoeClient } from './client.ts'
import { createMockTransport } from './mockTransport.ts'

test('customer WhatsApp OTP login, /me, and logout', async () => {
  const { fetcher } = createMockTransport()
  const client = createLaundryMoeClient({ fetcher })

  const req = await client.requestCustomerOtp({ channel: 'whatsapp', destination: '+6281234567890' })
  assert.equal(req.channel, 'whatsapp')
  assert.ok(req.challengeId)

  const session = await client.verifyCustomerOtp({ challengeId: req.challengeId, code: '123456', name: 'Rina' })
  assert.equal(session.customer.name, 'Rina')
  assert.ok(session.csrfToken)

  const me = await client.getCustomerMe()
  assert.equal(me.name, 'Rina')

  await client.logoutCustomer()
  await assert.rejects(() => client.getCustomerMe(), (err) => err instanceof ApiError && err.status === 401)
})

test('staff branch CRUD, optimistic locking 409, polygon coverage switch, preview, and version history', async () => {
  const { fetcher } = createMockTransport()
  const client = createLaundryMoeClient({ fetcher })

  await client.loginStaff('owner@laundrymoe.id', 'owner-pass-1234')

  const initial = await client.listStaffBranches()
  assert.equal(initial.length, 4)

  const created = await client.createStaffBranch({
    code: 'SDA-KOTA',
    name: 'LaundryMoe Sidoarjo Kota',
    addressText: 'Jl. Diponegoro, Sidoarjo',
    location: { lat: -7.4478, lng: 112.7183 },
    coverageType: 'radius',
    radiusMeters: 4000,
    priority: 120,
  })
  assert.equal(created.code, 'SDA-KOTA')
  assert.equal(created.version, 1)

  // Optimistic lock update
  const updated = await client.updateStaffBranch(created.id, {
    expectedVersion: 1,
    name: 'LaundryMoe Sidoarjo Pusat',
  })
  assert.equal(updated.version, 2)

  // Stale expectedVersion -> 409 VERSION_CONFLICT
  await assert.rejects(
    () => client.updateStaffBranch(created.id, { expectedVersion: 1, name: 'Stale Edit' }),
    (err) => err instanceof ApiError && err.status === 409 && err.code === 'VERSION_CONFLICT' && err.currentVersion === 2,
  )

  // Switch branch from radius to polygon and verify coverage check + version history
  const poly = {
    type: 'MultiPolygon',
    coordinates: [[[[112.70, -7.43], [112.74, -7.43], [112.74, -7.47], [112.70, -7.47], [112.70, -7.43]]]],
  }
  const preview = await client.previewBranchCoverage(created.id, { coverageType: 'polygon', coverage: poly })
  assert.equal(typeof preview.newlyUncoveredAddresses, 'number')

  const withPoly = await client.updateStaffBranchCoverage(created.id, {
    expectedVersion: 2,
    coverageType: 'polygon',
    coverage: poly,
    reason: 'Switch Sidoarjo to polygon',
  })
  assert.equal(withPoly.coverageType, 'polygon')
  assert.equal(withPoly.coverageVersionNo, 2)

  const inside = await client.checkCoverage({ lat: -7.45, lng: 112.72 })
  assert.equal(inside.covered, true)
  assert.equal(inside.recommendedBranchId, created.id)

  const versions = await client.listBranchCoverageVersions(created.id)
  assert.equal(versions.length, 2)

  // Archive (soft-delete) hides branch from public active coverage
  const archived = await client.archiveStaffBranch(created.id, { active: false, expectedVersion: withPoly.version, reason: 'Temporary pause' })
  assert.equal(archived.status, 'archived')
  const afterArchive = await client.checkCoverage({ lat: -7.45, lng: 112.72 })
  assert.equal(afterArchive.covered, false)
})

test('T03 cross-branch isolation: branch-scoped admin cannot access other branches or create branches', async () => {
  const { fetcher } = createMockTransport()
  const client = createLaundryMoeClient({ fetcher })

  await client.loginStaff('admin-pusat@laundrymoe.id', 'admin-pass-1234')
  const visible = await client.listStaffBranches()
  assert.equal(visible.length, 1)
  assert.equal(visible[0].code, 'SBY-PUSAT')

  await assert.rejects(
    () => client.getStaffBranch('01900000-0000-7000-8000-000000000202'),
    (err) => err instanceof ApiError && err.status === 403,
  )
  await assert.rejects(
    () =>
      client.createStaffBranch({
        code: 'UNAUTH',
        name: 'Unauthorized',
        addressText: 'Test',
        location: { lat: -7.25, lng: 112.75 },
        coverageType: 'radius',
        radiusMeters: 3000,
      }),
    (err) => err instanceof ApiError && err.status === 403,
  )
})

test('F2 gate T01 & T02: atomic slot capacity contention (no oversell) and idempotent order retry/conflict', async () => {
  const { fetcher } = createMockTransport()
  const client = createLaundryMoeClient({ fetcher })

  const otp = await client.requestCustomerOtp({ channel: 'whatsapp', destination: '+6281234567890' })
  await client.verifyCustomerOtp({ challengeId: otp.challengeId, code: '123456', name: 'Rina' })

  // Unpinned address saves as pending and cannot book
  const unpinned = await client.createAddress({
    label: 'Tanpa Pin',
    addressLine: 'Jl. Belum Pin',
    recipientName: 'Rina',
    recipientPhone: '081234567890',
  })
  assert.equal(unpinned.verificationStatus, 'pending')

  const pinned = await client.createAddress({
    label: 'Rumah',
    addressLine: 'Tegalsari, Surabaya',
    recipientName: 'Rina',
    recipientPhone: '081234567890',
    location: { lat: -7.2654, lng: 112.7425 },
  })
  assert.equal(pinned.verificationStatus, 'verified')

  const branches = await client.listPublicBranches()
  const catalog = await client.getCatalog(branches[0].id)
  const slots = await client.listSlots(branches[0].id)
  assert.equal(slots[0].maxStops, 1)

  const orderInput = {
    pickupAddressId: pinned.id,
    pickupSlotId: slots[0].id,
    requestedLines: [{ serviceId: catalog[0].id, estimatedQty: 4 }],
    bagCount: 2,
    pickupHandoverMode: 'direct',
    returnMethod: 'delivery',
    acceptedPolicyVersionId: '01900000-0000-7000-8000-000000000100',
  }

  // T02: Same Idempotency-Key returns exact same order without double-reserving slot
  const first = await client.createOrder(orderInput, 'idem-order-1')
  const replayed = await client.createOrder(orderInput, 'idem-order-1')
  assert.equal(replayed.id, first.id)
  assert.equal(first.containers.length, 2)

  // T02: Reusing same Idempotency-Key with modified payload returns 409 IDEMPOTENCY_CONFLICT
  await assert.rejects(
    () => client.createOrder({ ...orderInput, bagCount: 3 }, 'idem-order-1'),
    (err) => err instanceof ApiError && err.status === 409 && err.code === 'IDEMPOTENCY_CONFLICT',
  )

  // T01: Second distinct booking for the same 1-stop slot fails 409 SLOT_CAPACITY_EXCEEDED (no oversell)
  await assert.rejects(
    () => client.createOrder(orderInput, 'idem-order-2'),
    (err) => err instanceof ApiError && err.status === 409 && err.code === 'SLOT_CAPACITY_EXCEEDED',
  )
})

test('F2 gate T10: dispatch batch -> courier pickup fails with pending media and succeeds once R2 upload completes', async () => {
  const { fetcher } = createMockTransport()
  const customerClient = createLaundryMoeClient({ fetcher })
  const staffClient = createLaundryMoeClient({ fetcher })

  const otp = await customerClient.requestCustomerOtp({ channel: 'whatsapp', destination: '+6281234567890' })
  await customerClient.verifyCustomerOtp({ challengeId: otp.challengeId, code: '123456', name: 'Rina' })
  const addr = await customerClient.createAddress({
    label: 'Rumah',
    addressLine: 'Tegalsari, Surabaya',
    recipientName: 'Rina',
    recipientPhone: '081234567890',
    location: { lat: -7.2654, lng: 112.7425 },
  })
  const branches = await customerClient.listPublicBranches()
  const catalog = await customerClient.getCatalog(branches[0].id)
  const slots = await customerClient.listSlots(branches[0].id)

  const order = await customerClient.createOrder({
    pickupAddressId: addr.id,
    pickupSlotId: slots[1].id,
    requestedLines: [{ serviceId: catalog[0].id, estimatedQty: 3 }],
    bagCount: 2,
    pickupHandoverMode: 'direct',
    returnMethod: 'delivery',
    acceptedPolicyVersionId: '01900000-0000-7000-8000-000000000100',
  })

  const staff = await staffClient.loginStaff('owner@laundrymoe.id', 'owner-pass-1234')
  const batch = await staffClient.createDispatchBatch({
    branchId: order.branchId,
    slotId: slots[1].id,
    courierId: staff.user.id,
    orderedStops: [{ orderId: order.id, visitType: 'pickup' }],
  })
  const locked = await staffClient.lockDispatchBatch(batch.id, batch.version)
  await staffClient.departDispatchBatch(locked.id, locked.version)

  const visits = await staffClient.listCourierVisits()
  assert.equal(visits.length, 1)

  // T10: Create presigned R2 intent (status=pending), attempt pickup before upload completes -> rejected 422
  const intent = await staffClient.createMediaUploadIntent({
    purpose: 'pickup_proof',
    mimeType: 'image/jpeg',
    sizeBytes: 120_000,
    branchId: order.branchId,
  })
  await assert.rejects(
    () =>
      staffClient.completeCourierPickup(order.id, {
        stopId: visits[0].id,
        containerCount: 2,
        recipientName: 'Rina',
        evidenceMediaId: intent.mediaId,
        expectedVersion: order.version,
      }),
    (err) => err instanceof ApiError && err.status === 422 && err.code === 'MEDIA_NOT_AVAILABLE',
  )

  // Complete R2 upload -> pickup succeeds and moves custody to courier
  const completedMedia = await staffClient.completeMediaUpload(intent.mediaId)
  assert.equal(completedMedia.status, 'available')

  const pickedUp = await staffClient.completeCourierPickup(order.id, {
    stopId: visits[0].id,
    containerCount: 2,
    recipientName: 'Rina',
    evidenceMediaId: completedMedia.id,
    expectedVersion: order.version,
  })
  assert.equal(pickedUp.custodyHolder, 'courier')
  assert.equal(pickedUp.lifecycle, 'in_fulfillment')
})

test('F3 gates T06, T07, T08, T12, T13, T18: end-to-end fulfillment, QC rework approval, DOKU webhook, 24h deadline recovery, failed delivery return', async () => {
  const { fetcher, advanceTimeMs, runDeliveryDeadlineCron, getCheckoutMerchantRef } = createMockTransport()
  const customer = createLaundryMoeClient({ fetcher })
  const staff = createLaundryMoeClient({ fetcher })

  // 1. Customer books an order with 2 services (cks + bed)
  const otp = await customer.requestCustomerOtp({ channel: 'whatsapp', destination: '+6281234567890' })
  await customer.verifyCustomerOtp({ challengeId: otp.challengeId, code: '123456', name: 'Rina' })
  const addr = await customer.createAddress({
    label: 'Rumah',
    addressLine: 'Tegalsari, Surabaya',
    recipientName: 'Rina',
    recipientPhone: '081234567890',
    location: { lat: -7.2654, lng: 112.7425 },
  })
  const branches = await customer.listPublicBranches()
  const cat = await customer.getCatalog(branches[0].id)
  const slots = await customer.listSlots(branches[0].id)
  const order = await customer.createOrder({
    pickupAddressId: addr.id,
    pickupSlotId: slots[1].id,
    requestedLines: [
      { serviceId: cat[0].id, estimatedQty: 4 },
      { serviceId: cat[1].id, estimatedQty: 1 },
    ],
    bagCount: 2,
    pickupHandoverMode: 'direct',
    returnMethod: 'delivery',
    acceptedPolicyVersionId: '01900000-0000-7000-8000-000000000100',
  })

  // 2. Operator receives intake & finalizes inspection -> automatic invoice + queued jobs
  await staff.loginStaff('operator@laundrymoe.id', 'op-pass-1234')
  const received = await staff.receiveOrderIntake(order.id, { actualBags: 2, expectedVersion: order.version })
  assert.equal(received.custodyHolder, 'branch')

  const billing = await staff.finalizeInspection(order.id, {
    bags: 2,
    condition: 'Normal',
    evidenceId: 'ref-insp-1',
    quantities: [
      { serviceId: cat[0].id, quantity: 5 },
      { serviceId: cat[1].id, quantity: 1 },
    ],
  })
  assert.equal(billing.stage, 5)
  assert.equal(billing.invoice.total, 5 * 10000 + 35000 + 5000)

  // 3. T12: 1st rework allowed for operator; 2nd rework blocked without qc.approve_rework
  await staff.transitionJob(order.id, cat[0].id, { targetStatus: 'working', expectedVersion: 1 })
  await staff.transitionJob(order.id, cat[0].id, { targetStatus: 'qc', expectedVersion: 2 })
  await staff.transitionJob(order.id, cat[0].id, { targetStatus: 'rework', reason: 'Noda kerah', expectedVersion: 3 })
  await staff.transitionJob(order.id, cat[0].id, { targetStatus: 'working', expectedVersion: 4 })
  await staff.transitionJob(order.id, cat[0].id, { targetStatus: 'qc', expectedVersion: 5 })
  await assert.rejects(
    () => staff.transitionJob(order.id, cat[0].id, { targetStatus: 'rework', reason: 'Masih ada noda', expectedVersion: 6 }),
    (err) => err instanceof ApiError && err.status === 403 && err.code === 'REWORK_APPROVAL_REQUIRED',
  )

  // Owner (has qc.approve_rework) approves 2nd rework, then finishes & packs line 1
  const owner = await staff.loginStaff('owner@laundrymoe.id', 'owner-pass-1234')
  await staff.transitionJob(order.id, cat[0].id, { targetStatus: 'rework', reason: 'Approve rework #2', expectedVersion: 6 })
  await staff.transitionJob(order.id, cat[0].id, { targetStatus: 'working', expectedVersion: 7 })
  await staff.transitionJob(order.id, cat[0].id, { targetStatus: 'qc', expectedVersion: 8 })
  await staff.transitionJob(order.id, cat[0].id, { targetStatus: 'packed', expectedVersion: 9 })

  // 4. T06: Line 2 is NOT packed yet -> markOrderReady MUST fail 422
  await assert.rejects(
    () => staff.markOrderReady(order.id),
    (err) => err instanceof ApiError && err.status === 422 && err.code === 'JOBS_NOT_ALL_PACKED',
  )

  // Pack line 2 -> sets immutable readyAt + 24h deliveryPaymentDeadline
  await staff.transitionJob(order.id, cat[1].id, { targetStatus: 'working', expectedVersion: 1 })
  await staff.transitionJob(order.id, cat[1].id, { targetStatus: 'qc', expectedVersion: 2 })
  await staff.transitionJob(order.id, cat[1].id, { targetStatus: 'packed', packageCount: 2, storageLocation: 'Rak A2', expectedVersion: 3 })

  const readySnap = await staff.markOrderReady(order.id)
  assert.equal(readySnap.stage, 6)
  assert.ok(readySnap.readyAt && readySnap.deliveryPaymentDeadline)

  // 5. Smartlink POS reference NEVER marks order paid (T07 / F20)
  const posCase = await staff.recordSmartlinkPosReference(billing.invoice.id, {
    outletCode: 'SBY-PUSAT',
    transactionId: 'SL-9901',
    observedAmountIdr: billing.invoice.total,
  })
  assert.equal(posCase.state, 'reconciled')
  assert.equal((await customer.getOrderPayment(order.id)).payment, 'unpaid')

  // 6. Customer creates DOKU checkout; single pending checkout reused on concurrent retry
  const co1 = await customer.createOrderCheckout(order.id)
  const co2 = await customer.createOrderCheckout(order.id)
  assert.equal(co1.id, co2.id)
  const merchantRef = getCheckoutMerchantRef(co1.id)

  // T18: Invalid signature rejected 401
  const badSig = await fetcher('/webhooks/doku/notifications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Request-Id': 'wh-bad', Signature: 'HMACSHA256=WRONG' },
    body: JSON.stringify({ transaction: { status: 'SUCCESS', date: readySnap.readyAt, original_request_id: 'r1' }, order: { invoice_number: merchantRef, amount: billing.invoice.total } }),
  })
  assert.equal(badSig.status, 401)

  // T07 / T18: Wrong amount quarantined without marking paid
  await fetcher('/webhooks/doku/notifications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Request-Id': 'wh-wrong-amt', Signature: 'HMACSHA256=VALID_MOCK_SIG' },
    body: JSON.stringify({ transaction: { status: 'SUCCESS', date: readySnap.readyAt, original_request_id: 'r1' }, order: { invoice_number: merchantRef, amount: 1000 } }),
  })
  assert.equal((await customer.getOrderPayment(order.id)).payment, 'pending')

  // 7. T08: Advance clock +25h & run 24h deadline cron -> delivery eligibility temporarily lost!
  const onTimePaidAt = new Date(Date.parse(readySnap.deliveryPaymentDeadline) - 60_000).toISOString()
  advanceTimeMs(25 * 3600_000)
  runDeliveryDeadlineCron()
  assert.equal((await customer.getOrderPayment(order.id)).deliveryEligibilityLost, true)

  // Delayed DOKU webhook arrives with on-time provider paidAt <= deadline -> restores delivery eligibility!
  await fetcher('/webhooks/doku/notifications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Request-Id': 'wh-success-1', Signature: 'HMACSHA256=VALID_MOCK_SIG' },
    body: JSON.stringify({ transaction: { status: 'SUCCESS', date: onTimePaidAt, original_request_id: 'r1' }, order: { invoice_number: merchantRef, amount: billing.invoice.total } }),
  })
  // Duplicate & out-of-order FAILED webhook must NEVER downgrade SUCCESS (T18)
  await fetcher('/webhooks/doku/notifications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Request-Id': 'wh-success-1', Signature: 'HMACSHA256=VALID_MOCK_SIG' },
    body: JSON.stringify({ transaction: { status: 'SUCCESS', date: onTimePaidAt, original_request_id: 'r1' }, order: { invoice_number: merchantRef, amount: billing.invoice.total } }),
  })
  await fetcher('/webhooks/doku/notifications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Request-Id': 'wh-late-fail', Signature: 'HMACSHA256=VALID_MOCK_SIG' },
    body: JSON.stringify({ transaction: { status: 'FAILED', date: onTimePaidAt, original_request_id: 'r1' }, order: { invoice_number: merchantRef, amount: billing.invoice.total } }),
  })

  const paidSnap = await customer.getOrderPayment(order.id)
  assert.equal(paidSnap.payment, 'paid')
  assert.equal(paidSnap.deliveryEligibilityLost, false)

  // 8. T13: Schedule delivery -> release -> fail delivery -> rescheduling blocked until failed-return ack -> redeliver & complete
  const sched = await staff.scheduleOrderDelivery(order.id, { slotId: slots[1].id, expectedVersion: 11 })
  const dBatch = await staff.createDispatchBatch({
    branchId: order.branchId,
    slotId: slots[1].id,
    courierId: owner.user.id,
    orderedStops: [{ orderId: order.id, visitType: 'delivery' }],
  })
  const locked = await staff.lockDispatchBatch(dBatch.id, dBatch.version)
  await staff.departDispatchBatch(locked.id, locked.version)
  const released = await staff.dispatchRelease(order.id, { batchId: dBatch.id, packageCount: 2, expectedVersion: sched.version })
  assert.equal(released.custodyHolder, 'courier')

  const failed = await staff.failCourierVisit(order.id, { stopId: dBatch.stops[0].id, reason: 'Rumah kosong', expectedVersion: released.version })
  assert.equal(failed.custodyHolder, 'courier')

  // T13: Rescheduling delivery MUST fail 409 until branch acknowledges physical return
  await assert.rejects(
    () => staff.scheduleOrderDelivery(order.id, { slotId: slots[1].id, expectedVersion: failed.version }),
    (err) => err instanceof ApiError && err.status === 409 && err.code === 'FAILED_RETURN_ACK_REQUIRED',
  )

  const returnedToBranch = await staff.receiveFailedReturn(order.id, {
    stopId: dBatch.stops[0].id,
    packageCount: 2,
    note: 'Paket kembali utuh',
    expectedVersion: failed.version,
  })
  assert.equal(returnedToBranch.custodyHolder, 'branch')

  // Complete via branch handover with R2 photo proof
  const proofIntent = await staff.createMediaUploadIntent({ purpose: 'branch_handover_proof', mimeType: 'image/jpeg', sizeBytes: 50_000, branchId: order.branchId })
  const proofDone = await staff.completeMediaUpload(proofIntent.mediaId)
  const completed = await staff.completeBranchHandover(order.id, {
    packageCount: 2,
    recipientName: 'Rina',
    evidenceMediaId: proofDone.id,
    expectedVersion: returnedToBranch.version,
  })
  assert.equal(completed.lifecycle, 'completed')
  assert.equal(completed.custodyHolder, 'recipient')
})

test('F4 gates T11, T14, T16 & report redaction: cancel-after-pickup return_required, split-authority refund, deduplicated inbox, finance redaction', async () => {
  const { fetcher, getCheckoutMerchantRef, getReceiptIdForOrder, enqueueInbox } = createMockTransport()
  const customer = createLaundryMoeClient({ fetcher })
  const staff = createLaundryMoeClient({ fetcher })

  // Setup customer + address + 2 orders
  const otp = await customer.requestCustomerOtp({ channel: 'whatsapp', destination: '+6281234567890' })
  const sess = await customer.verifyCustomerOtp({ challengeId: otp.challengeId, code: '123456', name: 'Rina' })
  const addr = await customer.createAddress({
    label: 'Rumah',
    addressLine: 'Tegalsari, Surabaya',
    recipientName: 'Rina',
    recipientPhone: '081234567890',
    location: { lat: -7.2654, lng: 112.7425 },
  })
  const branches = await customer.listPublicBranches()
  const cat = await customer.getCatalog(branches[0].id)
  const slots = await customer.listSlots(branches[0].id)

  const order1 = await customer.createOrder({
    pickupAddressId: addr.id,
    pickupSlotId: slots[1].id,
    requestedLines: [{ serviceId: cat[0].id, estimatedQty: 4 }],
    bagCount: 1,
    pickupHandoverMode: 'direct',
    returnMethod: 'branch',
    acceptedPolicyVersionId: '01900000-0000-7000-8000-000000000100',
  })
  const order2 = await customer.createOrder({
    pickupAddressId: addr.id,
    pickupSlotId: slots[1].id,
    requestedLines: [{ serviceId: cat[0].id, estimatedQty: 3 }],
    bagCount: 1,
    pickupHandoverMode: 'direct',
    returnMethod: 'branch',
    acceptedPolicyVersionId: '01900000-0000-7000-8000-000000000100',
  })

  await staff.loginStaff('owner@laundrymoe.id', 'owner-pass-1234')

  // T11: Staff cancels order2 AFTER branch intake custody -> handoverStatus becomes return_required
  const rec2 = await staff.receiveOrderIntake(order2.id, { actualBags: 1, expectedVersion: order2.version })
  const cancelledAfterPickup = await staff.cancelStaffOrder(order2.id, { reason: 'Permintaan pelanggan pasca jemput', expectedVersion: rec2.version })
  assert.equal(cancelledAfterPickup.lifecycle, 'cancelled')
  assert.equal(cancelledAfterPickup.handoverStatus, 'return_required')

  // Complete order1 through payment & branch handover so customer can submit claim
  const rec1 = await staff.receiveOrderIntake(order1.id, { actualBags: 1, expectedVersion: order1.version })
  const bill = await staff.finalizeInspection(order1.id, {
    bags: 1,
    condition: 'Normal',
    evidenceId: 'insp-1',
    quantities: [{ serviceId: cat[0].id, quantity: 4 }],
  })
  await staff.transitionJob(order1.id, cat[0].id, { targetStatus: 'working', expectedVersion: 1 })
  await staff.transitionJob(order1.id, cat[0].id, { targetStatus: 'qc', expectedVersion: 2 })
  await staff.transitionJob(order1.id, cat[0].id, { targetStatus: 'packed', packageCount: 1, expectedVersion: 3 })

  const co = await customer.createOrderCheckout(order1.id)
  const ref = getCheckoutMerchantRef(co.id)
  await fetcher('/webhooks/doku/notifications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Request-Id': 'wh-f4-1', Signature: 'HMACSHA256=VALID_MOCK_SIG' },
    body: JSON.stringify({ transaction: { status: 'SUCCESS', date: new Date().toISOString(), original_request_id: 'r-f4' }, order: { invoice_number: ref, amount: bill.invoice.total } }),
  })

  // T16: Transactional notification dedupe — repeating same dedupeKey produces 1 inbox item
  enqueueInbox(sess.customer.id, 'ReceiptVerified', `paid:${order1.id}`, 'Pembayaran diterima', 'Duplicate attempt', `/orders/${order1.id}`)
  const inbox = await customer.listNotifications()
  assert.equal(inbox.length, 1)
  await customer.markNotificationRead(inbox[0].id)
  const inboxAfterRead = await customer.listNotifications()
  assert.ok(inboxAfterRead[0].readAt)

  const bhProofIntent = await staff.createMediaUploadIntent({ purpose: 'branch_handover_proof', mimeType: 'image/jpeg', sizeBytes: 40_000, branchId: order1.branchId })
  const bhProof = await staff.completeMediaUpload(bhProofIntent.mediaId)
  await staff.completeBranchHandover(order1.id, { packageCount: 1, recipientName: 'Rina', evidenceMediaId: bhProof.id, expectedVersion: rec1.version + 4 })

  // T14: Claim -> Escalate -> Approve -> Propose Refund -> Approve Refund (NOT succeeded yet) -> Execute with exact amount + R2 proof
  const claim = await customer.submitOrderClaim(order1.id, { category: 'Kerusakan kain', note: 'Kancing lepas' })
  // Deciding before escalation fails 422
  await assert.rejects(
    () => staff.decideClaim(claim.id, { status: 'approved', note: 'Premature', expectedVersion: claim.version }),
    (err) => err instanceof ApiError && err.status === 422 && err.code === 'ESCALATION_REQUIRED',
  )
  const esc = await staff.escalateClaim(claim.id, { note: 'Perlu review owner', expectedVersion: claim.version })
  const decided = await staff.decideClaim(claim.id, { status: 'approved', note: 'Disetujui kompensasi Rp15.000', expectedVersion: esc.version })
  assert.equal(decided.status, 'approved')

  const receiptId = getReceiptIdForOrder(order1.id)
  const proposed = await staff.proposeRefund({ receiptId, claimId: claim.id, amountIdr: 15000, reason: 'Kompensasi kancing' })
  assert.equal(proposed.status, 'proposed')

  const approved = await staff.decideRefund(proposed.id, { decision: 'approve', approvedAmountIdr: 15000, note: 'OK Owner', expectedVersion: proposed.version })
  // T14: Approved is NOT succeeded yet!
  assert.equal(approved.status, 'approved')
  assert.equal(approved.approvedAmountIdr, 15000)

  const refProofIntent = await staff.createMediaUploadIntent({ purpose: 'refund_proof', mimeType: 'image/jpeg', sizeBytes: 30_000, branchId: order1.branchId })
  const refProof = await staff.completeMediaUpload(refProofIntent.mediaId)

  // Mismatched execution amount rejected 422
  await assert.rejects(
    () => staff.recordRefundExecution(approved.id, { executedAmountIdr: 10000, executionReference: 'TRF-1', executionProofMediaId: refProof.id, expectedVersion: approved.version }),
    (err) => err instanceof ApiError && err.status === 422 && err.code === 'AMOUNT_MISMATCH',
  )

  const executed = await staff.recordRefundExecution(approved.id, {
    executedAmountIdr: 15000,
    executionReference: 'TRF-BCA-9901',
    executionProofMediaId: refProof.id,
    expectedVersion: approved.version,
  })
  assert.equal(executed.status, 'succeeded')
  assert.equal(executed.executedAmountIdr, 15000)

  // Scoped reports: Owner with reports.finance sees financial totals; Operator without reports.finance sees redacted nulls
  const ownerSummary = await staff.getReportsSummary('2026-01-01', '2026-12-31')
  assert.equal(ownerSummary.grossPaidIdr, bill.invoice.total)
  assert.equal(ownerSummary.refundedIdr, 15000)

  await staff.loginStaff('operator@laundrymoe.id', 'op-pass-1234')
  const opSummary = await staff.getReportsSummary('2026-01-01', '2026-12-31')
  assert.equal(opSummary.orderCount, 2)
  assert.equal(opSummary.grossPaidIdr, null)
  assert.equal(opSummary.refundedIdr, null)
})

test('F5 gate T15: logout clears session/CSRF and prevents cross-user private state access', async () => {
  const { fetcher } = createMockTransport()
  const userA = createLaundryMoeClient({ fetcher })

  const otp = await userA.requestCustomerOtp({ channel: 'whatsapp', destination: '+6281234567890' })
  await userA.verifyCustomerOtp({ challengeId: otp.challengeId, code: '123456', name: 'Rina' })
  await userA.createAddress({
    label: 'Rumah Rina',
    addressLine: 'Tegalsari',
    recipientName: 'Rina',
    recipientPhone: '081234567890',
    location: { lat: -7.2654, lng: 112.7425 },
  })
  assert.equal((await userA.listAddresses()).length, 1)

  await userA.logoutCustomer()

  // Any subsequent private read or mutation without re-authenticating MUST fail 401
  await assert.rejects(() => userA.listAddresses(), (err) => err instanceof ApiError && err.status === 401)
  await assert.rejects(
    () => userA.createAddress({ label: 'After Logout', addressLine: 'X', recipientName: 'X', recipientPhone: '0812' }),
    (err) => err instanceof ApiError && err.status === 401,
  )
})
