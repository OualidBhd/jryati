'use client'
import {useEffect,useRef,useState} from 'react'
import {LayoutDashboard,CalendarDays,Settings as Gear,ChartNoAxesCombined,Target,Plus,Trophy,Timer,CalendarCheck2,Flag,Pencil,ChevronLeft,Footprints,HeartPulse,Activity,NotebookText,Route,Check,ChartSpline,Info,Zap,TriangleAlert,Medal,Search,Mountain,TimerReset} from 'lucide-react'
import {schema,Data,Run,sortRuns,pace,fastest,isTest,types,clock,dateText,estimate,progress,today,daysBetween} from './model'
import Chart from './Chart'
import HealthPanel from './HealthPanel'
import {RefreshCw} from 'lucide-react'
import {Modal,Settings,GoalForm,RunForm,Save} from './Forms'
const pages=['الرئيسية','الحصص ديالي','التحليل','الأهداف']
const icons=[LayoutDashboard,NotebookText,ChartNoAxesCombined,Target]
const headers=['مرحبا بيك','الحصص ديالي','تحليل الحصص','أهداف 5 كلم']
const days=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت']
type Box='sync'|'settings'|'goal'|'new'|'edit'|null
type Store={version:number,data:Data}
function dateNow(d:string){return days[new Date(d).getUTCDay()]+'، '+dateText(d)}
export default function App(){
 const [store,set]=useState<Store>(),[page,show]=useState(0),[box,modal]=useState<Box>(null),[focused,focus]=useState<Run>(),[chosen,choose]=useState(''),[msg,notify]=useState(''),[error,fail]=useState(''),[busy,lock]=useState(false)
 const [receive,incoming]=useState('')
 useEffect(()=>{
  function check(){
    const hash=window.location.hash
    if(hash!=='#health'&&!hash.startsWith('#run='))return
    window.history.replaceState(window.history.state,'',location.pathname+location.search)
    incoming(hash==='#health'?'':hash);modal('sync')
  }
  check()
  window.addEventListener('hashchange',check)
  return ()=>window.removeEventListener('hashchange',check)
 },[])
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const key='jryati-local-journal-v1'
 useEffect(()=>{
 try{
 const raw=localStorage.getItem(key)
 if(raw){
 const value=JSON.parse(raw)
 set({version:value.version,data:schema.parse(value.data)})
 }else set({version:0,data:{days:3,goals:[1500,1200],routine:[4,2],runs:[]}})
 }catch{fail('ما قدرناش نقراو السجل. تأكد أن التخزين مسموح فهاد المتصفح.')}
 },[])
 function go(i:number,id=''){show(i);choose(id);window.scrollTo(0,0)}
 function popup(s:Box,r?:Run){if(!busy){incoming('');modal(s);focus(r);fail('')}}
 const edit=(r:Run)=>popup('edit',r)
 const analyze=(r:Run)=>go(2,r.id)
 const save:Save=async (next,r)=>{
 if(busy||!store)return
 lock(true);fail('')
 try{
 const last=localStorage.getItem(key)
 if((last?JSON.parse(last).version:0)!==store.version){fail('السجل تبدّل فصفحة أخرى. عاود حمّل الصفحة.');return}
 if(!schema.safeParse(next).success){fail('تأكد من المعطيات اللي دخلتي.');return}
 const updated={version:store.version+1,data:next}
 localStorage.setItem(key,JSON.stringify(updated))
 set(updated)
 if((box==='new'||box==='sync')&&r)analyze(r)
 modal(null);focus(undefined);notify('تحفّظات التغييرات')
 if(timer.current)clearTimeout(timer.current)
 timer.current=setTimeout(()=>notify(''),2700)
 }catch{fail('ما تحفّظش السجل. راجع المساحة والتخزين فالمتصفح.')}finally{lock(false)}
 }
 if(!store)return <div className="loader"><img src="./favicon.svg" width="54" alt="جريتي"/>{error?<><p>{error}</p><button className="primary" onClick={()=>location.reload()}>عاود جرّب</button></>:<span>كنوجدو السجل ديالك...</span>}</div>
 const {data}=store,runs=sortRuns(data.runs),tests=runs.filter(isTest),best=fastest(tests),now=today()
 const goals=<Goals data={data} tests={tests} edit={()=>popup('goal')} full={page===3}/>
 const routine=<Routine data={data} edit={()=>popup('settings')}/>
 const chart=runs.length?<Chart runs={runs} open={analyze}/>:<PaceCalculator/>
 return <>
 <header><div className="wrapmain bar">
 <button className="brand" onClick={()=>go(0)}><img src="./favicon.svg" alt="" width="42"/>جريتي</button>
 <nav>{pages.map((n,i)=>{const Icon=icons[i];return <button key={i} aria-current={page===i?'page':undefined} onClick={()=>go(i)}><Icon size={19}/>{n}</button>})}</nav>
 <div className="tools"><button aria-label="الإعدادات والسجل" className="iconbtn" onClick={()=>popup('settings')}><Gear size={22}/></button><span className="divider"/><button className="avatar" aria-label="الملف ديالي" onClick={()=>popup('settings')}><Footprints size={21}/></button></div></div></header>
 <main className="wrapmain">
 <div className="between title"><div><h1>{headers[page]}{!page&&<span className="wave">👋</span>}</h1><div className="muted">{page===0?dateNow(now):page===1?runs.length+' حصص مسجّلة':page===2?'قارن جوج حصص وشوف شنو تبدّل فالأداء ديالك':'من أول كرونو مسجّل حتى للهدف ديالك'}</div></div>
 <div className="titleActions">{page!==3&&<button className="secondary syncButton" onClick={()=>popup('sync')}><RefreshCw size={17}/>مزامنة</button>}
 <button className="primary new"  onClick={()=>popup(page===3?'goal':'new')}>{page===3?<Pencil size={18}/>:<Plus size={21}/>} {page===3?'عدّل الأهداف':'زيد حصة'}</button></div></div>
 {page===0&&<>
 {!best?<section className="hero welcome"><div className="heroInfo"><div className="row record"><Trophy size={21}/>تحدّي 5 كلم</div>
 <h2>كل جرية كتقرّبك لهدفك</h2>
 <p>سجّل وقتك، قارن الحصص ديالك وتبّع التقدّم ديالك.</p>
 <button className="start" onClick={()=>popup('new')}><Plus size={18}/>{runs.length?'زيد حصة':'سجّل أول جرية'}</button>
 </div></section>:<section className="hero"><div className="heroInfo"><div className="row record"><Trophy size={23} strokeWidth={2}/>الرقم القياسي ديالي فـ 5 كلم</div>
 <div className={'time '+(best&&best.sec>=3600?'long':'')} dir="ltr">{best?clock(best.sec):'—'}</div>
 {best?<div className="row facts"><span><Timer size={19}/><bdi>{clock(pace(best))}</bdi> د/كلم</span><i/><span><CalendarDays size={18}/>{dateText(best.date)}</span></div>:<span>سجّل تيست أو سباق 5 كلم</span>}
 </div></section>}
 <div className="deviceNote"><Info size={16}/>السجل كيبقى غير فهاد المتصفح. <button className="link" onClick={()=>popup('settings')}>النسخة الاحتياطية</button></div>
 <div className="dashboard">{chart}{goals}<History runs={runs} edit={edit} analyze={analyze} more={()=>go(1)}/>{routine}</div></>}
 {page===1&&<History runs={runs} edit={edit} analyze={analyze}/>}
 {page===2&&<Analysis key={chosen} runs={runs} initial={chosen} edit={edit} goals={data.goals}/>}
 {page===3&&<div className="dashboard goalsview">{goals}<div className="stack">{routine}<section className="card"><h2><Info/>كيفاش تحسبات النسبة؟</h2><p>{tests.length?<>حسبنا شحال ربحتي من أول تيست أو سباق مسجّل (<bdi>{clock(tests[0].sec)}</bdi>) حتى لأحسن كرونو (<bdi>{clock(best!.sec)}</bdi>) وقسمناه على الوقت اللي خاصك تربح باش توصل لكل هدف.</>:'سجّل تيست أو سباق 5 كلم باش تشوف التقدّم.'} النسبة كتبيّن شحال قطعت من فرق الوقت، وما كتتوقّعش إمتى غتوصل للهدف.</p></section></div></div>}
 </main>
 {box&&<Modal close={()=>popup(null)} title={box==='sync'?'مزامنة Apple Health':box==='settings'?'الروتين والإعدادات':box==='goal'?'أهداف 5 كلم':box==='new'?'زيد حصة جديدة':'عدّل الحصة'}>
 <fieldset disabled={busy}>{box==='sync'?<HealthPanel hash={receive} data={data} save={save} analyze={r=>{popup(null);analyze(r)}}/>:box==='settings'?<Settings data={data} save={save}/>:box==='goal'?<GoalForm data={data} save={save}/>:<RunForm data={data} save={save} edit={focused}/>}</fieldset>
 {busy&&<p role="status">كنحفظو التغييرات...</p>}{error&&<p role="alert">{error} <button className="link" onClick={()=>location.reload()}>عاود حمّل</button></p>}</Modal>}
 {msg&&<div className="toast" role="status"><Check size={18}/>{msg}</div>}
 </>
}
function storeIsCustom(d:Data){return d.runs.length>0||d.goals.join(',')!=='1500,1200'}
function PaceCalculator(){
 const [seconds,update]=useState(1500)
 return <section className="card calculator">
 <div className="between"><h2><Timer/>حسب الريتم ديالك</h2><span>5 كلم</span></div>
 <div className="between values"><span>الوقت المستهدف<bdi>{clock(seconds)}</bdi></span><span>الريتم لكل كلم<bdi>{clock(seconds/5)}</bdi></span></div>
 <input type="range" min="720" max="3600" step="5" aria-label="وقت 5 كلم بالثواني" aria-valuetext={clock(seconds)} dir="ltr" value={seconds} onChange={e=>update(+e.target.value)}/>
 <div className="between small" dir="ltr"><span>12:00</span><span>60:00</span></div>
 <div className="splits">{[1,2,3,4,5].map(d=><div key={d}>{d} كلم<bdi>{clock(seconds*d/5)}</bdi></div>)}</div>
 </section>
}
function Goals({data,tests,edit,full}:{data:Data,tests:Run[],edit:()=>void,full:boolean}){
 const best=fastest(tests)
 return <section className="card targets"><div className="between"><h2><Target/>{!storeIsCustom(data)?"أهداف مقترحة":"الأهداف ديالي"}</h2>{!full&&<button className="iconbtn" aria-label="عدّل الأهداف" onClick={edit}><Pencil size={18}/></button>}</div>
 {data.goals.map((goal,i)=>{
 const done=best&&best.sec<=goal
 const percent=best?progress(tests[0].sec,best.sec,goal):0
 const Icon=done?Check:i?Mountain:Flag
 return <div key={goal} className={'goal '+(i?'purple':'')+(done?' completed':'')}>
 <div className="between"><div className="row"><span className="tile"><Icon size={22}/></span><strong>{i===0?'الهدف الأول':i===data.goals.length-1?'الهدف البعيد':'الهدف '+(i+1)}</strong></div><bdi className="gtime">{clock(goal)}</bdi></div>
 <div className="track" role="progressbar" aria-valuenow={percent} aria-label={'الهدف '+clock(goal)}><div style={{width:percent+'%'}}/></div>
 <div className="between gmeta"><span>{done?'وصلتي للهدف':best?<>باقي <bdi>{clock(best.sec-goal)}</bdi> دقيقة</>:'سجّل أول كرونو'}</span><bdi>{percent}%</bdi></div>
 {full&&<div className="splits">{[.4,1,2,3,4].map(d=><div key={d}>{d<1?'400 م':d+' كلم'}<bdi>{clock(goal*d/5)}</bdi></div>)}</div>}
 </div>})}
 </section>
}
function Routine({data,edit}:{data:Data,edit:()=>void}){
 return <section className="card routine"><div className="between"><h2><CalendarCheck2/>{data.runs.length?"الروتين ديالي":"الروتين الأسبوعي"}</h2><button className="iconbtn" aria-label="عدّل الروتين" onClick={edit}><Pencil size={18}/></button></div><div className="frequency"><strong>{data.days}</strong> {data.days===1?'نهار':data.days===2?'أيام':'أيام'} فالسيمانة تقريباً</div>
 <div className="row wrap">{data.routine.map(k=><span className={'tag t'+k} key={k}>{k===2?<Zap size={16}/>:<Activity size={16}/>}{types[k]}</span>)}</div>
 <p className="small">تقدر تبدّل الروتين من القلم. {data.runs.some(r=>daysBetween(today(),r.date)<7)?'أيام الجري المسجّلة فآخر 7 أيام · '+new Set(data.runs.filter(r=>daysBetween(today(),r.date)<7).map(r=>r.date)).size:'ما تسجلات حتى حصة فآخر 7 أيام.'}</p></section>
}
function cadence(r?:Run){
 return r?.cad?(r.notes.includes('الكادونس تقريبية')?'≈ ':'')+r.cad:'—'
}
function Metrics({r}:{r:Run}){
 return <div className="metrics">
 <span><HeartPulse size={17}/>النبض <bdi>{r.hr?r.hr+' bpm':'—'}</bdi></span>
 <span><Footprints size={17}/>الكادونس <bdi>{r.cad?cadence(r)+' spm':'—'}</bdi></span>
 </div>
}
function History({runs,analyze,edit,more}:{runs:Run[],analyze:(r:Run)=>void,edit:(r:Run)=>void,more?:()=>void}){
 const [type,filter]=useState(-1),[query,search]=useState(''),[pain,only]=useState(false)
 const list=[...runs].reverse().filter(r=>(type<0||r.kind===type)&&(!pain||r.injury)&&[r.date,dateText(r.date),types[r.kind],r.notes,r.injury,clock(r.sec)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 return <section className="card history"><div className="between"><h2><NotebookText/>{more?'آخر الحصص':'سجل الحصص'}</h2>{more&&<button className="link" onClick={more}>شوف الكل<ChevronLeft size={17}/></button>}</div>
 {!more&&<div className="filters"><label><Search size={18}/><input aria-label="قلب فالسجل" placeholder="قلب بالتاريخ، الكرونو أو الملاحظات" value={query} onChange={e=>search(e.target.value)}/></label>
 <select aria-label="نوع الحصة" value={type} onChange={e=>filter(+e.target.value)}><option value="-1">جميع الحصص</option>{types.map((s,i)=><option key={i} value={i}>{s}</option>)}</select><label className="pain"><input type="checkbox" checked={pain} onChange={e=>only(e.target.checked)}/>فيها إصابة</label></div>}
 {!more&&list.length>0&&<div className="coverage"><span><HeartPulse size={17}/>النبض <bdi>{list.filter(r=>r.hr).length} / {list.length}</bdi></span><span><Footprints size={17}/>الكادونس <bdi>{list.filter(r=>r.cad).length} / {list.length}</bdi></span><small>عدد الحصص اللي فيها القياس من مجموع الحصص المعروضة</small></div>}
 {!list.length?<div className="empty">{runs.length?"ما كايناش حصص بهاد الاختيار.":"ملي تسجّل أول جرية، غتبان هنا ومعاها الرسم البياني ديال التقدّم."}</div>:<div className={'entries '+(more?'brief':'')}>
 <div className="entry legends"><span>الحصة</span><span>المسافة</span><span>المدة</span><span>الريتم</span>{!more&&<><span>النبض</span><span>الكادونس</span></>}</div>
 {list.slice(0,more?3:undefined).map(r=><div className="entry" key={r.id}>
 <button onClick={()=>analyze(r)} className="rname"><span className={'tile t'+r.kind}>{isTest(r)?<Medal size={20}/>:<Footprints size={20}/>}</span><span>{types[r.kind]}{r.injury&&<TriangleAlert color="#db7222" size={16}/>}<small>{dateText(r.date)}</small></span></button>
 <span>{r.km} كلم</span><bdi>{clock(r.sec)}</bdi><span><bdi>{clock(pace(r))}</bdi> د/كلم</span>
 {!more&&<><bdi className="wideMetric">{r.hr?r.hr+' bpm':'—'}</bdi><bdi className="wideMetric">{r.cad?cadence(r)+' spm':'—'}</bdi></>}
 <div className="row"><button aria-label={'تعديل '+dateText(r.date)} className="iconbtn" onClick={()=>edit(r)}><Pencil size={16}/></button><button aria-label={'تحليل '+dateText(r.date)} className="iconbtn" onClick={()=>analyze(r)}><ChartSpline size={19}/></button></div>
 <Metrics r={r}/>
 </div>)}</div>}
 {list.length>0&&<div className="metricNote">النبض بالدقات فالدقيقة، والكادونس بالخطوات فالدقيقة.{list.slice(0,more?3:undefined).some(r=>!r.hr||!r.cad)&&<> <bdi>—</bdi> القياس ما تسجّلش فالموقع.</>}{list.slice(0,more?3:undefined).some(r=>cadence(r).startsWith('≈'))&&<> <bdi>≈</bdi> تقدير من الخطوات والمدة.</>}</div>}
 </section>
}
function Analysis({runs,initial,edit,goals}:{runs:Run[],initial:string,edit:(r:Run)=>void,goals:number[]}){
 const [first,select]=useState(initial),[second,other]=useState('')
 const desc=[...runs].reverse(),a=desc.find(r=>r.id===first)||desc[0]
 if(!a)return <section className="card empty">زيد أول حصة باش يبان التحليل.</section>
 const rest=desc.filter(r=>r.id!==a.id),past=rest.filter(r=>r.date<=a.date)
 const b=rest.find(r=>r.id===second)||past.find(r=>r.kind===a.kind&&r.km===a.km)||past.find(r=>r.kind===a.kind&&Math.abs(r.km-a.km)<=a.km*.05)||past.find(r=>r.km===a.km)||past[0]||rest[0]
 const eq=b&&a.km===b.km
 const {time,a:samples}=estimate(runs,today()),best=fastest(runs.filter(isTest))
 const target=goals.find(g=>!best||best.sec>g)
 const painful=a.injury||desc[0]?.injury
 const compare=(n:number|null,k:number|null,isTime=false)=>{if(!b||!n||!k)return '—';const v=isTime?Math.round(n)-Math.round(k):+(n-k).toFixed(2);return v===0?'=':(v>0?'+':'−')+(isTime?clock(v):Math.abs(v))}
 const opts=(arr:Run[])=>arr.map(r=><option key={r.id} value={r.id}>{dateText(r.date)} · {types[r.kind]} · {clock(r.sec)}</option>)
 const paceGap=b?Math.round(pace(a))-Math.round(pace(b)):0
 return <div className="dashboard analysis"><div className="stack">
 <section className="card">
 <div className="between"><h2><ChartNoAxesCombined/>مقارنة الأداء</h2><button className="link" onClick={()=>edit(a)}><Pencil size={16}/>عدّل الحصة</button></div>
 <div className="fields"><label>الحصة اللي غنحلّلوها<select value={a.id} onChange={e=>{select(e.target.value);other('')}}>{opts(desc)}</select></label>
 {b&&<label>قارنها مع<select value={b.id} onChange={e=>other(e.target.value)}>{opts(rest)}</select></label>}</div>
 <div className="compare">
 <div><span>القياس</span><span>الحصة</span><span>المقارنة</span><span>الفرق</span></div>
 <div><span><Route/>المسافة (كلم)</span><bdi>{a.km}</bdi><bdi>{b?.km??'—'}</bdi><bdi>{compare(a.km,b?.km)}</bdi></div>
 <div><span><Timer/>المدة</span><bdi>{clock(a.sec)}</bdi><bdi>{b?clock(b.sec):'—'}</bdi><bdi>{eq?compare(a.sec,b.sec,true):'—'}</bdi></div>
 <div><span><Activity/>الريتم (د/كلم)</span><bdi>{clock(pace(a))}</bdi><bdi>{b?clock(pace(b)):'—'}</bdi><bdi>{b?compare(pace(a),pace(b),true):'—'}</bdi></div>
 <div><span><HeartPulse/>النبض (bpm)</span><bdi>{a.hr??'—'}</bdi><bdi>{b?.hr??'—'}</bdi><bdi>{compare(a.hr,b?.hr)}</bdi></div>
 <div><span><Footprints/>الكادونس (spm)</span><bdi>{cadence(a)}</bdi><bdi>{cadence(b)}</bdi><bdi>{compare(a.cad,b?.cad)}</bdi></div>
 </div>
 {b?<p className="hint">{paceGap?'الريتم ديال الحصة المختارة '+(paceGap<0?'أسرع':'أبطأ')+' بـ '+Math.abs(paceGap)+' ثانية فالكيلومتر.':'الريتم بحال بحال من بعد التقريب.'} {(!eq||a.kind!==b.kind)&&'نوع الحصة أو المسافة مختلفين، خذ هاد الفرق غير كمعلومة.'}</p>:<p>زيد حصة ثانية باش تقارن بيناتهم.</p>}
 {a.notes&&<p><b>ملاحظات الحصة</b><br/>{a.notes}</p>}{a.injury&&<p role="alert">الألم أو الإصابة · {a.injury}</p>}
 </section><Chart runs={runs} open={r=>{select(r.id);other('');window.scrollTo(0,0)}}/></div>
 <div className="stack"><section className="card estimate"><h2><TimerReset/>المستوى التقريبي فـ 5 كلم</h2>
 {time?<><strong dir="ltr">{clock(time)}</strong><span>بريتم <bdi>{clock(time/5)}</bdi> د/كلم</span>
 <p>هاد التقدير هو الوسيط ديال آخر 3 تيستات أو سباقات 5 كلم فآخر 60 يوم، حسب المتوفر. إلا كانو جوج خديْنا المتوسط ديالهم. ماشي توقّع مضمون لنهار السباق.</p>
 {samples.map(r=><div key={r.id} className="between sample">{dateText(r.date)}<bdi>{clock(r.sec)}</bdi></div>)}
 {samples.length===1&&<p>عندنا نتيجة وحدة حديثة، التقدير محدود.</p>}</>:<p>ما عندناش تيست أو سباق 5 كلم فآخر 60 يوم باش نقدّرو المستوى الحالي.</p>}
 <p>كنعتمدو غير على سباق أو تيست 5 كلم. التيمبو والإنترفالات ما كيدخلوش فالحساب.</p></section>
 <section className="card advise"><h2><Target/>الخطوة الجاية</h2>
 {painful?<p role="alert">كاين ألم أو إصابة فالحصة المختارة أو فآخر حصة. إلا ما زال الوجع، وقف الجري حتى تتعافى. إلا كان قوي أو بقى مستمر، شوف طبيب.</p>:<>
 {best&&target&&<p>باش توصل لـ <bdi>{clock(target)}</bdi> باقي تربح <bdi>{clock(best.sec-target)}</bdi> على الرقم ديالك، يعني تقريباً {+((best.sec-target)/5).toFixed(1)} ثانية لكل كلم.</p>}
 <p>{a.kind===3?'قارن التكرارات بنفس المسافة ونفس الراحة. سجّل وقت كل تكرار فالملاحظات.':a.kind===2?'قارن التيمبو ديالك بحصة بنفس المدة والمجهود. تبّع الريتم والنبض بجوج.':isTest(a)?'خلي ريتم السباق مرجع للمقارنة، وخلي الجري الخفيف مريح.':'قارن حصص بنفس المسافة والمجهود، وسجّل كيفاش حسّيتي من بعد كل حصة.'} عاود حصة مشابهة 3 أو 4 مرات قبل ما تزيد بالتدريج فالسرعة أو المسافة. ما تزيدش فيهوم بجوج دفعة وحدة.</p></>}
 <a href="https://www.nhs.uk/live-well/exercise/knee-pain-and-other-running-injuries/" target="_blank" rel="noreferrer">نصائح NHS على الجري والإصابات</a></section></div></div>
}
