import { useId, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarCheck2, Check, ChevronDown, CircleDollarSign, Target, UsersRound } from 'lucide-react'
import { change, format, metrics, shortDate, stageColors, stages } from './data'
import type { Metric, Report, Stats } from './data'
import { MetaLogo, Popover } from './ui'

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
  return <span className={'change ' + (positive ? 'up' : 'down')}><Arrow size={14} strokeWidth={2.2} aria-label={delta > 0 ? 'Up' : 'Down'}/>{Math.abs(delta)}%</span>
}
export function Metrics({data, select}: {data: Report, select: (m: Metric) => void}) {
  return <div className="metrics">
    {metrics.map(({key,label,definition}) => {
      const Icon = metricIcons[key]
      return <button key={key} className={'card metric metric-'+key} onClick={() => select(key)}
        title={definition+' View trend'} aria-label={'Show '+ label + ' trend, '+ format(key, data.stats[key])}>
        <span className="metric-name"><Icon size={17}/>{label}</span>
        <span className="metric-val">{format(key, data.stats[key])}</span>
        <span className="metric-change"><Change metric={key} {...data}/><span>vs prev. period</span></span>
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
  const label = metrics.find(m => m.key === metric)!.label
  const indices = Array.from({length:7}, (_, i) => Math.round((n-1)*i/6))
  return <section className="card performance">
    <div className="card-head">
      <h2><MetaLogo/>Ad performance</h2>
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
        aria-valuetext={shortDate(data.current[active].date) + ', ' + format(metric, current[active]) + ' ' + label + (compare ? ', previously '+format(metric,prior[active]) : '')}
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
            <stop stopColor="#3777ff" stopOpacity=".26"/><stop offset="1" stopColor="#4188ff" stopOpacity=".015"/>
          </linearGradient></defs>
          <path d={path+' L100,100 0,100Z'} fill={'url(#'+fillId+')'}/>
          {compare && <path d={line(prior,0,max)} stroke="#adb9cc" strokeDasharray="5 5" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" strokeLinecap="round"/>}
          <path d={path} stroke="#336dff" strokeWidth="2.7" vectorEffect="non-scaling-stroke" fill="none" strokeLinecap="round"/>
        </svg>
        {indices.map((i,j) => <span key={i} className={'axis-label tick-'+j} style={{left:x(i,n)+'%'}}>{shortDate(data.current[i].date)}</span>)}
        <div className="guide" style={{left: offset+'%', top: (1-current[active]/max)*100+'%'}}>
          <div className="focus-dot"/>
          <div className={'tooltip' + (offset>70?' flip':offset>50?' flip-narrow':'') + (current[active]/max < .28?' above':'')}>
            <strong>{shortDate(data.current[active].date)}</strong>
            <div><i/>{format(metric,current[active])} {metric === 'leads' || metric === 'booked' ? label.toLowerCase() : label}</div>
            {compare && point !== null && <div className="prev-tip"><i/>{format(metric,prior[active])} previous</div>}
          </div>
        </div>
      </div>
    </div>
  </section>
}

// Rounded stage transitions, with a minimum width for the final tap target.
function funnelShape(counts: number[]) {
  const heights = counts.map(n => 4 + 39 * n / counts[0])
  function edge(direction: number) {
    const points = heights.map((h,i) => [i*65+30,43+h*direction])
    if (direction > 0) points.reverse()
    let d = direction === 1 ? 'L320,' : 'M0,'
    d += points[0][1]
    points.forEach(([left,y],i) => {
      const [right,next] = points[i+1] ?? [direction===1?0:320,y]
      const slope = (n:number) => n===0 || n===points.length-1 ? 0 : (points[n+1][1]-points[n-1][1])/6
      d += i === 0 ? ' L'+left+','+y : ''
      d += i===points.length-1 ? ' L'+right+','+next :
        ' C'+[left+(right-left)/3,y+slope(i),right-(right-left)/3,next-slope(i+1),right,next].join(',')
    })
    return d
  }
  return edge(-1)+edge(1)+'Z'
}

export function PipelineSummary({stats, open}: {stats: Stats, open: (i:number) => void}) {
  const id = useId()
  const [focus, setFocus] = useState<number|null>(null)
  return <section className="card funnel-card">
    <div className="card-head"><h2>Lead pipeline</h2><button className="text-link" onClick={() => open(0)}>View all <ArrowRight size={15}/></button></div>
    <svg className="funnel" viewBox="0 0 320 86" preserveAspectRatio="none" aria-label="Stages from first inquiry to won deal" role="img">
      <defs><clipPath id={id}><path d={funnelShape(stats.counts)} /></clipPath></defs>
      <g clipPath={'url(#'+id+')'}>{stages.map((name,i) => <rect key={name} x={i*65} width="60" height="86" rx="4" fill={stageColors[i]} opacity={focus === null || focus===i?1:.5}
        onMouseEnter={() => setFocus(i)} onMouseLeave={() => setFocus(null)} onClick={() => open(i)}><title>{name} · {stats.counts[i]}</title></rect>)}</g>
    </svg>
    <div className="funnel-rows">{stages.map((name,i) => <button key={name} onClick={() => open(i)} onMouseEnter={() => setFocus(i)} onMouseLeave={() => setFocus(null)}>
      <i style={{backgroundColor:stageColors[i]}}/>{name}<b>{stats.counts[i]}</b><span>{Math.round(stats.counts[i]/stats.leads*1000)/10}%</span>
    </button>)}</div>
  </section>
}
