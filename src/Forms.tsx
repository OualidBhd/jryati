'use client'
import {useEffect,useRef,useState,ReactNode} from 'react'
import {X,Trash2,Plus,Download,Upload,Activity,ShieldCheck} from 'lucide-react'
import {Data,Run,types,today,parse,clock,pace,schema,isTest,fastest} from './model'
export type Save=(next:Data,run?:Run)=>Promise<void>
export function Modal({close,title,children}:{close:()=>void,title:string,children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;d.showModal();document.body.style.overflow='hidden';return()=>{d.close();document.body.style.overflow=''}},[])
 return <dialog ref={ref} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}><div className="dialogbody"><div className="between"><h2>{title}</h2><button className="iconbtn" aria-label="سدّ" onClick={close}><X size={21}/></button></div>{children}</div></dialog>
}
type Props={data:Data,save:Save}
export function RunForm({data,save,edit}:{edit?:Run}&Props){
 const [kind,pick]=useState(edit?.kind??4),[km,dist]=useState(edit?String(edit.km):''),[time,duration]=useState(edit?clock(edit.sec):''),[speed,rhythm]=useState(edit?clock(pace(edit)):'')
 const [byPace,switchTo]=useState(false),[error,invalid]=useState(''),[remove,ask]=useState(false)
 const seconds=parse(time),length=Number(km)
 const pb=fastest(data.runs.filter(r=>r.id!==edit?.id&&isTest(r)))
 function changeDist(k:string){dist(k);if(byPace)duration(+k&&parse(speed)?clock(+k*parse(speed)):'');else rhythm(+k&&seconds?clock(seconds/+k):'')}
 return <form onSubmit={async e=>{
 e.preventDefault()
 const values=new FormData(e.currentTarget)
 const num=(f:string)=>Number(values.get(f))||null
 const r:Run={id:edit?.id??crypto.randomUUID(),date:String(values.get('date')),kind,km:length,sec:seconds,hr:num('hr'),cad:num('cad'),notes:String(values.get('notes')).trim(),injury:String(values.get('injury')).trim()}
 if(!seconds||!parse(speed)||!length){invalid('دخل المسافة والمدة بحال 25:30 أو 01:04:30. الثواني خاصها تكون بين 00 و59.');return}
 if(!schema.shape.runs.safeParse([r]).success){invalid('راجع التاريخ، المسافة والوقت قبل ما تسجّل.');return}
 invalid('');await save({...data,runs:edit?data.runs.map(x=>x.id===edit.id?r:x):[...data.runs,r]},r)
 }}>
 <div className="fields">
 <label>نوع الحصة<select value={kind} onChange={e=>{pick(+e.target.value);if(+e.target.value===0)changeDist('5')}}>{types.map((s,i)=><option value={i} key={s}>{s}</option>)}</select></label>
 <label>التاريخ<input type="date" name="date" required max={today()} defaultValue={edit?.date??today()}/></label>
 <label>المسافة (كلم)<input type="number" step=".01" min=".01" max="500" inputMode="decimal" placeholder="5" required readOnly={kind===0} value={km} onChange={e=>changeDist(e.target.value)}/></label>
 <label>المدة (دقايق وثواني)<input placeholder="25:30" value={time} onChange={e=>{const t=e.target.value;duration(t);switchTo(false);rhythm(parse(t)&&length?clock(parse(t)/length):'')}}/></label>
 <label>الريتم (د/كلم)<input placeholder="05:06" value={speed} onChange={e=>{const s=e.target.value;rhythm(s);switchTo(true);duration(parse(s)&&length?clock(parse(s)*length):'')}}/></label>
 <label>متوسط النبض (bpm)<input type="number" min="1" max="300" inputMode="numeric" name="hr" defaultValue={edit?.hr??''} placeholder="اختياري"/></label>
 <label>الكادونس (خطوة/دقيقة)<input type="number" min="1" max="400" name="cad" inputMode="numeric" defaultValue={edit?.cad??''} placeholder="اختياري"/></label>
 <label>ألم أو إصابة<input dir="auto" name="injury" maxLength={250} defaultValue={edit?.injury??''} placeholder="خليه خاوي إلا ما كاينش"/></label>
 <label className="all">تفاصيل الحصة<textarea name="notes" rows={2} placeholder="مثلاً عدد التكرارات، مدة الراحة، وكيفاش حسّيتي..." maxLength={750} defaultValue={edit?.notes}/></label>
 </div>
 <div className="hint">{seconds&&length?<><Activity size={18}/> الريتم <bdi>{clock(seconds/length)}</bdi> د/كلم {length===5&&kind<=1&&pb?<span>{seconds===pb.sec?'نفس الرقم القياسي':(seconds<pb.sec?'أسرع من الرقم بـ ':'أبطأ من الرقم بـ ')+clock(seconds-pb.sec)}</span>:null}</>:'دخل المسافة ومعاها المدة أو الريتم، والآخر كيتحسب بوحدو.'}</div>
 {error&&<p role="alert">{error}</p>}
 {remove?<div className="actions"><strong>نمسحو هاد الحصة؟</strong><button type="button" onClick={()=>ask(false)}>رجوع</button><button type="button" className="danger" onClick={()=>save({...data,runs:data.runs.filter(r=>r.id!==edit?.id)})}>تأكيد المسح</button></div>:<div className="actions">{edit&&<button type="button" className="danger clear" onClick={()=>ask(true)}><Trash2 size={17}/>مسح</button>}<button className="primary">{edit?'حفظ التعديلات':'سجّل وحلّل الحصة'}</button></div>}
 </form>
}
export function GoalForm({data,save}:Props){
 const [gs,set]=useState(data.goals.map(clock)),[error,msg]=useState('')
 return <form onSubmit={e=>{e.preventDefault();const goals=gs.map(parse)
 if(!schema.shape.goals.safeParse(goals).success){msg('كتب كل كرونو بالدقايق والثواني بحال 25:00. كل هدف خاصو يكون أسرع من اللي قبلو، ودقيقة على الأقل.');return}
 save({...data,goals})}}>
 <p>رتّب أهداف 5 كلم من القريب للبعيد.</p>
 {gs.map((g,i)=><div className="goalinput" key={i}><label>الهدف {i+1}<input required value={g} placeholder="25:00" onChange={e=>set(gs.map((s,j)=>i===j?e.target.value:s))}/></label><span>الريتم <bdi>{parse(g)?clock(parse(g)/5):'—'}</bdi> د/كلم</span>{gs.length>1&&<button type="button" className="iconbtn" aria-label={'مسح الهدف '+(i+1)} onClick={()=>set(gs.filter((_,j)=>i!==j))}><Trash2 size={18}/></button>}</div>)}
 {error&&<p role="alert">{error}</p>}<div className="actions">{gs.length<8&&<button type="button" className="link" onClick={()=>set([...gs,''])}><Plus size={18}/>زيد هدف</button>}<button className="primary">حفظ الأهداف</button></div>
 </form>
}
export function Settings({data,save}:Props){
 const [backup,set]=useState<Data|null>(null),[err,msg]=useState('')
 const upload=useRef<HTMLInputElement>(null)
 function download(){const a=document.createElement('a');a.download='jryati-'+today()+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({jryati:1,data},null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 return <><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);save({...data,days:Number(f.get('days')),routine:f.getAll('routine').map(Number)})}}>
 <label>شحال من نهار كتجري فالسيمانة؟<select name="days" defaultValue={data.days}>{[1,2,3,4,5,6,7].map(n=><option key={n}>{n}</option>)}</select></label>
 <p>شنو الحصص اللي كتدير عادة؟</p><div className="checks">{types.map((name,i)=><label key={name}><input type="checkbox" name="routine" value={i} defaultChecked={data.routine.includes(i)}/>{name}</label>)}</div>
 <div className="actions"><button className="primary">حفظ الروتين</button></div></form>
 <hr/><h3>السجل ديالي</h3>
 <p>السجل كيتحفظ غير فهاد المتصفح. قبل ما تبدّل الجهاز ولا تمسح بيانات الموقع، حمّل نسخة. النسخة الاحتياطية فيها حتى معلومات الإصابات، خلّيها فبلاصة آمنة.</p>
 <div className="row wrap"><button className="secondary" onClick={download}><Download size={18}/>حمّل نسخة JSON</button><button className="secondary" onClick={()=>upload.current?.click()}><Upload size={18}/>رجّع نسخة</button></div>
 <input hidden ref={upload} type="file" accept=".json,application/json" onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return
 try{if(file.size>8000000)throw Error();const obj=JSON.parse(await file.text());if(obj.jryati!==1)throw Error();set(schema.parse(obj.data));msg('')}
 catch{set(null);msg('ما قدرناش نقراو النسخة. اختار ملف JSON صحيح من جريتي.')}}}/>
 {err&&<p role="alert">{err}</p>}{backup&&<><p>هاد النسخة فيها {backup.runs.length} حصص. غادي تعوّض السجل كامل والأهداف والروتين. حمّل نسخة من السجل الحالي قبل التأكيد.</p><div className="actions"><button onClick={()=>set(null)}>إلغاء</button><button className="primary" onClick={()=>save(backup)}>تأكيد الاسترجاع</button></div></>}
 <p className="row"><ShieldCheck size={18}/> كل اللي كيستعمل هاد المتصفح يقدر يشوف السجل.</p></>
}
