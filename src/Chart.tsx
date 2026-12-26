'use client'
import {useRef,useState,useEffect} from 'react'
import {ChartSpline,CalendarDays} from 'lucide-react'
import {Run,clock,pace,dateText,today,daysBetween,isTest,types} from './model'
const names=['كرونو 5 كلم','الريتم','المسافة','النبض','الكادونس']
const units=['','د/كلم','كلم','bpm','spm']
export default function Chart({runs,open}:{runs:Run[],open:(r:Run)=>void}){
 const [metric,change]=useState(0),[period,range]=useState(0),[active,hover]=useState(-1)
 const ref=useRef<HTMLDivElement>(null)
 const [w,set]=useState(600)
 useEffect(()=>{const obs=new ResizeObserver(([e])=>set(Math.max(200,Math.round(e.contentRect.width))));obs.observe(ref.current!);return()=>obs.disconnect()},[])
 const data=runs.filter(r=>(!period||daysBetween(today(),r.date)<period)&&(!metric?isTest(r):metric===3?r.hr:metric===4?r.cad:true))
 const values=data.map(r=>[r.sec,pace(r),r.km,r.hr!,r.cad!][metric])
 const mx=Math.max(...values),mn=Math.min(...values)
 const fmt=(n:number)=>metric<=1?clock(n):String(+n.toFixed(2))
 const rough=(mx-mn)/4
 const steps=metric<=1?[1,2,5,10,15,20,30,60,90,120,180,300,600,900,1800,3600]:[.01,.02,.05,.1,.25,.5,1,2,5,10,20,25,50,100]
 const step=!rough?(metric<=1?30:1):steps.find(s=>s>=rough)||Math.ceil(rough)
 const min=Math.max(0,rough?Math.floor(mn/step)*step:Math.floor(mn/step)*step-step*2)
 const ticks=Math.max(4,Math.ceil((mx-min)/step))
 const l=metric<=1&&mx>=3500?70:48,right=w-30,bottom=178,top=23
 const py=(n:number)=>bottom-(n-min)/(step*ticks)*(bottom-top)
 const pts=values.map((v,i)=>({x:values.length===1?(l+right)/2:l+(right-l)*i/(values.length-1),y:py(v)}))
 const line=pts.map(({x,y},i)=>{if(!i)return 'M'+x+' '+y
 const p=pts[i-1],s=(x-p.x)*.39;return 'C'+(p.x+s)+' '+p.y+' '+(x-s)+' '+y+' '+x+' '+y}).join(' ')
 const last=pts.length-1,show=active>=0&&active<=last?active:last
 const skip=Math.max(1,Math.ceil(65*last/(right-l)))
 const selected=pts[show]
 return <section className="card chart">
 <div className="between"><h2><ChartSpline/>تطوّر الأداء</h2><label className="range"><CalendarDays size={16}/><select aria-label="الفترة" value={period} onChange={e=>{range(+e.target.value);hover(-1)}}><option value="0">كل الفترات</option><option value="30">آخر 30 يوم</option><option value="90">آخر 90 يوم</option><option value="180">آخر 180 يوم</option><option value="365">آخر عام</option></select></label></div>
 <div className="tabs">{names.map((n,i)=><button aria-pressed={metric===i} key={i} onClick={()=>{change(i);hover(-1)}}>{n}</button>)}</div>
 <div dir="ltr" ref={ref} className="plot" onMouseLeave={()=>hover(-1)}>
 {!data.length?<div className="empty" dir="rtl">ما كايناش قياسات لهاد الفترة. جرّب فترة أخرى أو زيد حصة.</div>:<>
 <svg viewBox={'0 0 '+w+' 217'} width={w} height="217" role="group" aria-label={names[metric]+' '+units[metric]}>
 <defs><linearGradient id="tint" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#2563ff" stopOpacity=".23"/><stop offset="100%" stopColor="#2563ff" stopOpacity=".015"/></linearGradient></defs>
 {Array.from({length:ticks+1},(_,i)=>{const v=min+i*step,y=py(v);return <g key={i}><line x1={l} x2={w-9} y1={y} y2={y} stroke="#dde4ee" strokeDasharray="4 4"/><text textAnchor="start" x="0" y={y+4}>{fmt(v)}</text></g>})}
 <path d={line+' L'+pts[last].x+' '+bottom+' L'+pts[0].x+' '+bottom+' Z'} fill="url(#tint)"/>
 <path d={line} stroke="#2563ff" strokeWidth="3" strokeLinejoin="round" fill="none"/>
 {pts.map(({x,y},i)=><g key={data[i].id}>
 {(i===last||(i%skip===0&&last-i>=skip))&&<text x={x} y="207" textAnchor="middle">{dateText(data[i].date,false)}</text>}
 {(last<32||i===show)&&<circle cx={x} cy={y} r={i===show?6:4.7} fill={i===show?'#2563ff':'white'} stroke={i===show?'#fff':'#2563ff'} strokeWidth={2.5}/>}
 {show===i&&<circle cx={x} cy={y} r={10} fill="#2563ff" opacity=".14"/>}
 <rect x={x-Math.min(25,(right-l)/(last||1)/2)} y={0} height={bottom+9} width={Math.min(50,(right-l)/(last||1))} fill="transparent" role="button" tabIndex={0} aria-label={dateText(data[i].date)+' '+fmt(values[i])} onPointerEnter={()=>hover(i)} onFocus={()=>hover(i)} onBlur={()=>hover(-1)} onClick={()=>open(data[i])} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')open(data[i])}}/>
 </g>)}
 </svg>
 <div className={'bubble '+(active>=0?'wide':'')} style={{top:selected.y-16,left:Math.min(w-(active>=0?78:metric?46:35),Math.max(active>=0?78:metric?46:35,selected.x))}}>
 {active>=0&&<div dir="rtl">{dateText(data[show].date)}<br/>{types[data[show].kind]}</div>}{fmt(values[show])} {units[metric]}</div></>}
 </div></section>
}
