import { useId, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarCheck2, Check, ChevronDown, CircleDollarSign, Target, UsersRound } from 'lucide-react'
import { change, format, metrics, shortDate, stageColors, stages } from './data'
import type { Metric, Report, Stats } from './data'
import { Popover } from './ui'

const metricIcons = { spend: CircleDollarSign, leads: UsersRound, cpl: Target, booked: CalendarCheck2 }
const x = (index: number, length: number) => index * 100 / (length - 1)

// Horizontal tangents at peaks keep the curve inside each adjacent pair of values.
function line(values: number[], min: number, max: number) {
  const points = values.map((v,i) => [x(i, values.length), (max-v) / (max-min || 1) * 100])
  const tangents = points.map(([,y],i) => {
    const prev = points[i-1]?.[1] ?? y
    const next = points[i+1]?.[1] ?? y
    return (y-prev)*(next-y) <= 0 ? 0 : (next-prev)/2
  })
  return points.reduce((path, [px,py], i) => {
    if (!i) return 'M' + px + ',' + py
    const [lastX,lastY] = points[i-1]
    const width = (px - lastX) * .39
    return path + ' C' + [lastX + width, lastY + tangents[i-1]*.32, px - width, py - tangents[i]*.32, px, py].join(',')
  }, '')
}

function Sparkline({values}: {values: number[]}) {
  const id = useId()
  const samples = Math.min(values.length, 16)
  const points = Array.from({length:samples}, (_,i) => {
    const part = values.slice(Math.floor(i*values.length/samples),Math.floor((i+1)*values.length/samples))
    return part.reduce((sum,n) => sum+n,0) / part.length
  })
  const path = line(points, Math.min(...points), Math.max(...points))
  return <svg className="spark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
      <stop stopColor="currentColor" stopOpacity=".21" /><stop offset="1" stopColor="currentColor" stopOpacity="0"/>
    </linearGradient></defs>
    <path d={path + ' L100,125 0,125Z'} fill={'url(#'+id+')'}/>
    <path d={path} stroke="currentColor" fill="none" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeWidth="1.8"/>
  </svg>
}

export function Change({metric, stats, prev}: {metric: Metric, stats: Stats, prev: Stats}) {
  const delta = change(stats[metric], prev[metric])
  if (delta === null || !delta) return <span className="change neutral">{delta === null ? '—' : '0%'}</span>
  const positive = metric === 'cpl' ? delta < 0 : delta > 0
  const Arrow = delta > 0 ? ArrowUpRight : ArrowDownRight
  return <span className={'change ' + (metric==='spend' ? 'neutral' : positive ? 'up' : 'down')}><Arrow size={14} strokeWidth={2.2} aria-label={delta > 0 ? 'Up' : 'Down'}/>{Math.abs(delta)}%</span>
}
export function Metrics({data, select, active}: {data: Report, active:Metric, select: (m: Metric) => void}) {
  return <div className="metrics" aria-label="Choose a metric to chart">
    {metrics.map(({key,label,definition}) => {
      const Icon = metricIcons[key]
      return <button key={key} aria-pressed={key===active} className={'card metric metric-'+key} onClick={() => select(key)}
        title={definition+' View trend'} aria-label={'Show '+ label + ' trend, '+ format(key, data.stats[key])}>
        <span className="metric-name"><Icon size={17}/>{label}</span>
        <span className="metric-val">{format(key, data.stats[key])}</span>
        <span className="metric-change"><Change metric={key} {...data}/><span>vs prior {data.days}d</span></span>
        <Sparkline values={data.current.map(d => d[key])}/>
      </button>
    })}
  </div>
}

export function Performance({data, metric, select}: {data: Report, metric: Metric, select: (m: Metric) => void}) {
  const [point, setPoint] = useState<number | null>(null)
  const [compare, setCompare] = useState(true)
  const fillId = useId()
  const current = data.current.map(d => d[metric])
  const prior = data.prior.map(d => d[metric])
  const peak = Math.max(...current, ...(compare ? prior : []))
  const step = Math.max(1, Math.ceil(peak * 1.05 / (metric === 'spend' ? 100 : metric === 'cpl' ? 20 : 4))) * (metric === 'spend' ? 25 : metric === 'cpl' ? 5 : 1)
  const max = step * 4
  const path = line(current, 0, max)
  const n = current.length
  const active = Math.min(point ?? Math.round((n-1)*.655), n-1)
  const offset = x(active,n)
  const displayValue = (value:number) => metric==='cpl' && !value ? '—' : format(metric,value)
  const label = metrics.find(m => m.key === metric)!.label
  const indices = Array.from({length:7}, (_, i) => Math.round((n-1)*i/6))
  return <section className="card performance">
    <div className="card-head">
      <h2>Performance trend</h2>
      <Popover buttonClass="button compact" trigger={<>{label}<ChevronDown size={14}/></>}>
        {close => <div className="choices">{metrics.map(m => <button key={m.key} aria-pressed={metric===m.key} onClick={() => {select(m.key);close()}}>{m.label}{m.key === metric && <Check size={14}/>}</button>)}</div>}
      </Popover>
    </div>
    <div className="legend">
      <span title={data.range}>This period</span>
      <button aria-pressed={compare} onClick={() => setCompare(!compare)} title={data.prevRange+' · Toggle comparison'}>Previous period</button>
    </div>
    <div className="graph">
      <div className="plot" tabIndex={0} role="slider" aria-label={label + ' by day'} aria-valuemin={1} aria-valuemax={n} aria-valuenow={active+1}
        aria-valuetext={shortDate(data.current[active].date) + ', ' + displayValue(current[active]) + ' ' + label + (compare ? ', previously '+displayValue(prior[active]) : '')}
        onKeyDown={e => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {e.preventDefault(); setPoint(Math.max(0,Math.min(n - 1,active + (e.key === 'ArrowLeft' ? -1 : 1))))}
          if (e.key === 'Home') setPoint(0)
          if (e.key === 'End') setPoint(n-1)
        }}
        onPointerMove={e => {
          const rect = e.currentTarget.getBoundingClientRect()
          setPoint(Math.max(0, Math.round((e.clientX - rect.left)/rect.width*(n-1))))
        }} onPointerLeave={() => setPoint(null)} onBlur={() => setPoint(null)}>
        {[4,3,2,1,0].map(i => <div key={i} className="gridline" style={{bottom: (25*i)+'%'}}><span>{metric === 'spend' || metric === 'cpl' ? '$' : ''}{step*i}</span></div>)}
        <svg className="plot-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#15b9fc" stopOpacity=".26"/><stop offset="1" stopColor="#15b9fc" stopOpacity=".015"/>
          </linearGradient></defs>
          <path d={path+' L100,100 0,100Z'} fill={'url(#'+fillId+')'}/>
          {compare && <path d={line(prior,0,max)} stroke="#61758e" strokeDasharray="5 5" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" strokeLinecap="round"/>}
          <path d={path} stroke="#47caff" strokeWidth="2.4" vectorEffect="non-scaling-stroke" fill="none" strokeLinecap="round"/>
        </svg>
        {indices.map((i,j) => <span key={i} className={'axis-label tick-'+j} style={{left:x(i,n)+'%'}}>{shortDate(data.current[i].date)}</span>)}
        <div className="guide" style={{left: offset+'%', top: (1-current[active]/max)*100+'%'}}>
          <div className="focus-dot"/>
          <div className={'tooltip' + (offset>70?' flip':offset>50?' flip-narrow':'') + (current[active]/max < .28?' above':'')}>
            <strong>{shortDate(data.current[active].date)}</strong>
            <div><i/>{displayValue(current[active])} {metric === 'leads' || metric === 'booked' ? label.toLowerCase() : label}</div>
            {compare && point !== null && <div className="prev-tip"><i/>{displayValue(prior[active])} previous</div>}
          </div>
        </div>
      </div>
    </div>
  </section>
}

export function PipelineSummary({stats, open}: {stats: Stats, open: (i:number) => void}) {
  return <section className="card funnel-card">
    <div className="card-head"><h2>Lead pipeline</h2><button className="text-link" onClick={() => open(0)}>View all <ArrowRight size={15}/></button></div>
    <div className="funnel-rows">{stages.map((name,i) => {
      const pct = stats.leads ? Math.round(stats.counts[i]/stats.leads*1000)/10 : 0
      return <button key={name} onClick={() => open(i)}>
        {name}<span className="track"><i style={{background:stageColors[i],width:pct+'%'}}/></span>
        <b>{stats.counts[i]}</b><span>{pct}%</span>
      </button>
    })}</div>
  </section>
}
