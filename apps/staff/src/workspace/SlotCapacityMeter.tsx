export default function SlotCapacityMeter({used,max,label}:{used:number;max:number;label:string}){
  return <span className="schedule-capacity-meter"><span><span>{label}</span><strong>{used}<small> / {max}</small></strong></span><span className="schedule-capacity-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={used} aria-valuetext={`${used} dari ${max}`} data-level={used>=max?'full':used/max>=.75?'near':'normal'}><i style={{width:`${Math.min(100,used/max*100)}%`}}/></span></span>
}
