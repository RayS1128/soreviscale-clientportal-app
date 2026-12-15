import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowUpRight, CalendarDays, Check, ChevronDown, X } from 'lucide-react'
import { day, periods, shortDate } from './data'

export function MetaLogo() {
  return <svg viewBox="0 0 36 24" width="23" height="17" fill="none" aria-label="Meta" role="img">
    <path d="M18 9.2C14.5 4 12.5 2.3 9.9 2.3 5.3 2.3 2 11.3 2 16.2 2 19.6 3.5 21.7 6.4 21.7 9.2 21.7 10.5 20.1 13.6 15L20.2 5.5C22.1 3.1 23.6 2.3 25.6 2.3 30.1 2.3 34 10.3 34 16.2 34 19.5 32.4 21.7 29.6 21.7 26.7 21.7 25.4 19.7 22.3 15.1L18 9.2Z" stroke="#0866ff" strokeWidth="4" />
  </svg>
}
export function SlackLink() {
  return <a className="slack" href="https://app.slack.com/client" target="_blank" rel="noopener noreferrer">
    <svg width="18" height="18" viewBox="0 0 32 32" aria-hidden="true">
      {['#36c5f0','#2eb67d','#ecb22e','#e01e5a'].map((fill,i) => <g key={fill} fill={fill} transform={'rotate('+(i*90)+' 16 16)'}>
        <rect x=".5" y="8.3" width="14.4" height="6.6" rx="3.3"/><path d="M14.9 7.1V3.8a3.3 3.3 0 1 0-3.3 3.3Z"/>
      </g>)}
    </svg>Open Slack<ArrowUpRight size={15}/>
  </a>
}
export function HouseMark() {
  return <span className="house-mark"><svg width="25" height="25" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M3 26 15.9 4 29 26M9.5 26 19.2 9.6M16 26l6.5-10.9M22.3 26l3.3-5.6" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round"/></svg></span>
}
export function Popover({trigger, children, buttonClass = 'button', label, align = 'right'}: {
  trigger: ReactNode, children: (close: () => void) => ReactNode, buttonClass?: string, label?: string, align?: 'left' | 'right'
}) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    function outside(e: Event) { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') { setOpen(false); button.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return <div className="popover-wrap" ref={wrap}>
    <button ref={button} aria-label={label} aria-expanded={open} aria-controls={open ? id : undefined} className={buttonClass} onClick={() => setOpen(!open)}>{trigger}</button>
    {open && <div id={id} className={'popover ' + align}>{children(() => { setOpen(false); button.current?.focus() })}</div>}
  </div>
}
export function PeriodPicker({ days, setDays }: { days: number, setDays: (n:number) => void }) {
  return <Popover trigger={<><CalendarDays size={16}/>Last {days} days<ChevronDown size={15}/></>}>
    {close => <div className="period-options"><div className="menu-title">Date range</div>{periods.map(n =>
      <button key={n} onClick={() => {setDays(n); close()}} aria-pressed={days === n}>
        <span>Last {n} days<small>{shortDate(day(1-n))} – {shortDate(day(0),true)}</small></span>{days === n && <Check size={16}/>}
      </button>)}</div>}
  </Popover>
}
export function Dialog({title, close, children, wide = false}: {title: string, close: () => void, children: ReactNode, wide?:boolean}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    document.body.classList.add('locked')
    return () => {el.close(); document.body.classList.remove('locked')}
  }, [])
  return <dialog className={wide ? 'wide' : ''} ref={ref} aria-labelledby={id} onCancel={close}
    onClick={e => { if (e.target === ref.current) close() }}>
    <div className="dialog-inner">
      <div className="dialog-head"><h2 id={id}>{title}</h2><button className="icon-btn" aria-label="Close" onClick={close}><X size={19}/></button></div>
      {children}
    </div>
  </dialog>
}
export function Status({children}: { children: string }) {
  return <span className={'status status-'+children.toLowerCase().replaceAll(' ', '-')}>{children}</span>
}
export function Empty({children}: {children: ReactNode}) {
  return <div className="empty">{children}</div>
}
