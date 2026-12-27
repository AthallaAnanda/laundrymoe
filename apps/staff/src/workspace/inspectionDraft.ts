import { lineTotal, orderDiscount, services, type Order, type PriceLine } from '@laundrymoe/domain/data'

export function validInspectionQuantities(order:Order, quantities:Record<string,number>) {
  return order.serviceIds.length>0&&order.serviceIds.every(id=>services.some(service=>service.id===id)&&Number.isFinite(quantities[id])&&quantities[id]>0)
}
export function buildInspectionLines(order:Order, quantities:Record<string,number>):PriceLine[] {
  const lines=order.serviceIds.map(id=>{
    const service=services.find(item=>item.id===id)
    if(!service)throw new Error('Layanan pesanan tidak ditemukan. Hubungi Admin.')
    return {label:service.name,qty:quantities[id],unit:service.unit,price:order.estimate.find(line=>line.label===service.name)?.price??service.price}
  })
  return [...lines,...order.estimate.filter(line=>!line.unit)]
}
export function inspectionPreview(order:Order, quantities:Record<string,number>) {
  if(!validInspectionQuantities(order,quantities))return undefined
  const lines=buildInspectionLines(order,quantities)
  const subtotal=lineTotal(lines),discount=orderDiscount({...order,final:lines})
  return {lines,subtotal,discount,total:subtotal-discount}
}
