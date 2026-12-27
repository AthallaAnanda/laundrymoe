import type { Slot } from '@laundrymoe/domain/prototype'
import { branches } from '@laundrymoe/domain/store'

export type SlotUsage={stops:number;units:number}
export const scheduleBranchName=(id:string)=>branches.find(branch=>branch.id===id)?.name.replace('LaundryMoe ','')??id
export const slotStates={available:{label:'Tersedia',color:'#78a995'},near:{label:'Hampir penuh',color:'#c69b5e'},full:{label:'Penuh',color:'#bd7e8b'},closed:{label:'Ditutup',color:'#9a9eaa'},cutoff:{label:'Lewat batas',color:'#abb1bd'}}
export type SlotStatus=keyof typeof slotStates
export const slotStateOptions=Object.entries(slotStates).map(([id,item])=>({id,label:item.label}))
export const slotCutoff=(slot:Slot,minutes:number)=>Date.parse(`${slot.day}T${String(slot.start).padStart(2,'0')}:00:00+07:00`)-minutes*60000
export function slotStatus(slot:Slot,used:SlotUsage,cutoffMinutes:number,now:number):SlotStatus {
  if(slot.closed)return 'closed'
  if(now>=slotCutoff(slot,cutoffMinutes))return 'cutoff'
  if(used.stops>=slot.maxStops||used.units>=slot.maxUnits)return 'full'
  if(Math.max(used.stops/slot.maxStops,used.units/slot.maxUnits)>=.75)return 'near'
  return 'available'
}
export function shiftSlotDay(day:string,offset:number){
  return new Date(Date.parse(`${day}T12:00:00+07:00`)+offset*86400000).toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'})
}
export const formatSlotDay=(day:string,options:Intl.DateTimeFormatOptions={day:'numeric',month:'short',year:'numeric'})=>new Date(`${day}T12:00:00+07:00`).toLocaleDateString('id-ID',{...options,timeZone:'Asia/Jakarta'})
export const cutoffTime=(slot:Slot,minutes:number)=>new Date(slotCutoff(slot,minutes)).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Jakarta'})+' WIB'
export type CapacityRow={slot:Slot;used:SlotUsage;status:SlotStatus}
export function capacityError(value:number,min:number,max:number){
  return !Number.isInteger(value)||value<min||value>max?`Isi bilangan bulat ${min}–${max}. Kapasitas tidak boleh kurang dari reservasi terpakai.`:undefined
}
