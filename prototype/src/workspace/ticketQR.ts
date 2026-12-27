import QRCode from 'qrcode'

/** Only opaque identities enter the lookup URL; no customer or billing data. */
export function ticketLookupURL(orderId: string, containerId: string, location: Pick<Location, 'origin' | 'pathname'> = window.location) {
  return `${location.origin}${location.pathname}?workspaceOrder=${encodeURIComponent(orderId)}&container=${encodeURIComponent(containerId)}#admin`
}

export function ticketQRCode(orderId: string, containerId: string) {
  return QRCode.toDataURL(ticketLookupURL(orderId, containerId), {
    errorCorrectionLevel: 'M', margin: 4, scale: 8,
    color: { dark: '#000000', light: '#ffffff' },
  })
}
