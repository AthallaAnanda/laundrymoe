import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import './matrix-tooltip.css'

export type MatrixHelp={title:string;description:string;details?:string[];code?:string}
type Entry={anchor:HTMLElement;content:MatrixHelp;id:string;pinned:boolean}
type Controls={entry:Entry|null;show:(anchor:HTMLElement,content:MatrixHelp,id:string,pin?:boolean)=>void;leave:()=>void;close:()=>void}
const Context=createContext<Controls|null>(null)
export function MatrixTooltipProvider({children}:{children:ReactNode}){
  const [entry,setEntry]=useState<Entry|null>(null)
  const panel=useRef<HTMLDivElement>(null),timer=useRef<ReturnType<typeof setTimeout>>(),entryRef=useRef(entry)
  entryRef.current=entry
  const cancel=()=>{if(timer.current)clearTimeout(timer.current)}
  const close=()=>{cancel();setEntry(null)}
  const leave=()=>{cancel();if(!entryRef.current?.pinned)timer.current=setTimeout(()=>setEntry(null),160)}
  const show=(anchor:HTMLElement,content:MatrixHelp,id:string,pin=false)=>{cancel();setEntry(current=>{
    if(pin&&current?.id===id&&current.pinned)return null
    if(current?.id===id&&current.anchor===anchor&&JSON.stringify(current.content)===JSON.stringify(content)&&(!pin||current.pinned))return current
    return{anchor,content,id,pinned:pin||!!(current?.id===id&&current.pinned)}
  })}
  useEffect(()=>()=>cancel(),[])
  useLayoutEffect(()=>{
    if(!entry||!panel.current)return
    const update=()=>{
      if(!entry.anchor.isConnected){close();return}
      const rect=entry.anchor.getBoundingClientRect(),width=Math.min(340,innerWidth-24),height=Math.min(panel.current?.scrollHeight??180,innerHeight-24)
      const below=innerHeight-rect.bottom-12,top=below>=height?rect.bottom+8:rect.top-height-8>=12?rect.top-height-8:Math.max(12,Math.min(rect.bottom+8,innerHeight-height-12))
      if(panel.current)Object.assign(panel.current.style,{left:`${Math.max(12,Math.min(rect.left,innerWidth-width-12))}px`,top:`${top}px`,width:`${width}px`,maxHeight:`${innerHeight-top-12}px`})
    }
    update();const observer=new ResizeObserver(update);observer.observe(panel.current)
    const scroll=(event:Event)=>{if(panel.current?.contains(event.target as Node))return;close()}
    const outside=(event:PointerEvent)=>{if(!entry.anchor.contains(event.target as Node)&&!panel.current?.contains(event.target as Node))close()}
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close()}}
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key,true);window.addEventListener('scroll',scroll,true);window.addEventListener('resize',update)
    return()=>{observer.disconnect();document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key,true);window.removeEventListener('scroll',scroll,true);window.removeEventListener('resize',update)}
  },[entry])
  return <Context.Provider value={{entry,show,leave,close}}>{children}{entry&&createPortal(<div ref={panel} id={entry.id} className="workspace-theme matrix-tooltip" role="tooltip" onPointerEnter={cancel} onPointerLeave={leave}><strong>{entry.content.title}</strong><p>{entry.content.description}</p>{entry.content.details?.map((detail,index)=><p key={index}>{detail}</p>)}{entry.content.code&&<code>{entry.content.code}</code>}</div>,document.body)}</Context.Provider>
}
export function MatrixHelpTrigger({help,children,className='',cell=false,focusable=true}:{help:MatrixHelp;children:ReactNode;className?:string;cell?:boolean;focusable?:boolean}){
  const context=useContext(Context)!,id=useId(),active=context.entry?.id===id
  const content=cell?Children.map(children,child=>isValidElement(child)&&child.type==='input'?cloneElement(child as ReactElement<Record<string,unknown>>,{'aria-describedby':active?id:undefined}):child):children
  const events={onPointerEnter:(event:React.PointerEvent<HTMLElement>)=>{if(event.pointerType!=='touch')context.show(event.currentTarget,help,id)},onPointerLeave:context.leave,onFocus:(event:React.FocusEvent<HTMLElement>)=>context.show(event.currentTarget,help,id),onBlur:(event:React.FocusEvent<HTMLElement>)=>{if(!event.currentTarget.contains(event.relatedTarget as Node))context.close()}}
  return cell?<span {...events} className={className} tabIndex={focusable?0:undefined} role={focusable?'button':undefined} aria-label={focusable?help.title:undefined} aria-describedby={active?id:undefined} onClick={event=>{if(focusable)context.show(event.currentTarget,help,id,true)}} onKeyDown={event=>{if(focusable&&['Enter',' '].includes(event.key)){event.preventDefault();context.show(event.currentTarget,help,id,true)}}}>{content}</span>:<button {...events} type="button" className={`matrix-help-label ${className}`} aria-describedby={active?id:undefined} onClick={event=>context.show(event.currentTarget,help,id,true)}>{children}</button>
}
