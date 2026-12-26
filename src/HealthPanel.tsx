'use client'
import {useEffect,useRef,useState} from 'react'
import {Check,Copy,FileUp,Smartphone,ShieldCheck,HeartPulse,RefreshCw} from 'lucide-react'
import {clock,pace,dateText,types,type Run,type Data} from './model'
import {readApple,readLink,recent,previewRuns,applyRuns,duplicate} from './health'
import type {Save} from './Forms'


function read(k:string){try{return localStorage.getItem(k)||''}catch{return ''}}
function phone(local:string){
 let code=read(local)
 if(!code)try{code=crypto.randomUUID();localStorage.setItem(local,code)}catch{return ''}
 return code
}
type Selection={runs:Run[],skipped:number,invalid:number,known?:Run,paired?:boolean}
export default function HealthPanel({owner,data,save,hash,analyze}:{owner:string,data:Data,save:Save,hash:string,analyze:(r:Run)=>void}){
 const local='jryati-phone-v2-'+owner,auto='jryati-auto-v2-'+owner
 const [id,setId]=useState(''),[enabled,enable]=useState(false),[copied,copy]=useState(false),[problem,err]=useState('')
 const [sel,set]=useState<Selection>(),[chosen,tick]=useState<Set<string>>(new Set()),[progress,advance]=useState(-1),[kind,select]=useState(6)
 const [fileMode,tab]=useState(false),[approve,allow]=useState(false)
 const file=useRef<HTMLInputElement>(null),abort=useRef<AbortController|null>(null),processed=useRef('')
 const template=id?location.origin+location.pathname+'#run=DATE~KM~SEC~~~'+id:''
 function toggle(value:boolean){
 try{if(value)localStorage.setItem(auto,id);else localStorage.removeItem(auto);enable(value)}
 catch{err('هاد المتصفح ما كيسمحش بحفظ إعدادات الاختصار. استعمل الاستيراد بالملف.')}
 }
 useEffect(()=>{
 const device=phone(local),trusted=!!device&&read(auto)===device
 setId(device);enable(trusted)
 if(hash&&processed.current!==hash){
 processed.current=hash
 try{
 const result=readLink(hash),run=result.run,known=data.runs.find(a=>duplicate(a,run)),paired=!!device&&result.device===device
 set({runs:known?[]:[run],skipped:known?1:0,invalid:0,known,paired});tick(new Set([run.id]))
 if(!known&&trusted&&paired&&recent(run)&&document.visibilityState==='visible'&&window.top===window.self){
 void save({...data,runs:[...data.runs,run]},run)
 }
 }catch{err('ما قدرناش نقراو ملخّص الحصة. راجع صيغة التاريخ، المسافة بالكيلومتر والمدة بالثواني فالاختصار.')}
 }
 return ()=>abort.current?.abort()
 },[hash])
 async function open(f:File){
 err('');advance(0)
 const controller=new AbortController();abort.current=controller
 try{
 const result=await readApple(f,advance,controller.signal)
 if(controller.signal.aborted)return
 const runs=previewRuns(result.runs,data.runs)
 set({runs,skipped:result.runs.length-runs.length,invalid:result.invalid})
 tick(new Set(runs.map(r=>r.id)));select(6)
 }catch{if(!controller.signal.aborted)err('تعذّرت القراية. جرّب تفكّ الضغط وتختار ملف XML ديال Apple Health مباشرة. الحدّ هو 2 GB للملف من بعد فك الضغط.')}
 finally{if(!controller.signal.aborted)advance(-1)}
 }
 const existing=new Set(data.runs.map(r=>r.id))
 const updating=sel?.runs.filter(r=>existing.has(r.id)).length||0
 const summaries=sel?.runs.filter(r=>chosen.has(r.id))||[]
 const total=data.runs.length+summaries.filter(r=>!existing.has(r.id)).length
 function confirm(){
 if(!summaries.length)return
 const add=summaries.map(r=>sel?.runs.length===1&&!existing.has(r.id)?{...r,kind}:r)
 if(approve&&sel?.paired)toggle(true)
 void save({...data,runs:applyRuns(data.runs,add)},add[0])
 }
 if(sel)return <div className="health">
 <div className="syncsummary"><HeartPulse size={23}/><b>{sel.known?'هاد الحصة راه مسجّلة':updating?'تكميل القياسات · '+updating+' | حصص جديدة · '+(sel.runs.length-updating):sel.runs.length===1?'جرية جديدة':sel.runs.length?'حصص جديدة · '+sel.runs.length:'ما لقيناش جريات جديدة'}</b></div>
 {sel.known&&<><p>{dateText(sel.known.date)} · {sel.known.km} كلم · <bdi>{clock(sel.known.sec)}</bdi></p><p>لقينا نفس التوقيت أو حصة قريبة بزاف فنفس النهار. ما بدّلنا والو فالسجل.</p>{sel.paired&&<button className="link" onClick={()=>toggle(!enabled)}>{enabled?'وقّف الحفظ التلقائي':'فعّل الحفظ التلقائي للجريات الجاية من هاد الاختصار'}</button>}</>}
 {!sel.known&&(sel.skipped>0||sel.invalid>0)&&<p>حصص مكررة أو متشابهة · {sel.skipped} <br/>حصص بمعطيات ناقصة أو غير صالحة · {sel.invalid}</p>}
 {sel.runs.length>0&&<>
 {sel.runs.length>1&&<div className="between batch"><span>الاختيار ديالك · {summaries.length}</span><button className="link" onClick={()=>tick(chosen.size===sel.runs.length?new Set():new Set(sel.runs.map(r=>r.id)))}>{chosen.size===sel.runs.length?'حيّد الاختيار':'اختار الكل'}</button></div>}
 {updating>0&&<p>فالحصص المسجّلة غنكمّلو غير القياسات الناقصة من الملف. الكرونو والنوع والملاحظات ديالك غيبقاو محفوظين.</p>}
 <div className="runcheck">{sel.runs.map(r=><label key={r.id}>
 {sel.runs.length>1&&<input type="checkbox" checked={chosen.has(r.id)} onChange={()=>{const s=new Set(chosen);if(s.has(r.id))s.delete(r.id);else s.add(r.id);tick(s)}}/>}
 <span><b>{existing.has(r.id)?'تكميل · ':''}{dateText(r.date)}{r.id.startsWith('ah-')&&<> · <bdi>{r.id.slice(11,13)}:{r.id.slice(13,15)}</bdi></>}</b>
 <span>{r.km} كلم · <bdi>{clock(r.sec)}</bdi> · <bdi>{clock(pace(r))}</bdi> د/كلم</span>
 {(r.hr||r.cad)?<span>{r.hr&&'النبض '+r.hr+' '}{r.cad&&(r.notes.includes('الكادونس تقريبية')?' · الكادونس تقريباً ':' · الكادونس ')}{r.cad}</span>:null}</span></label>)}</div>
 {!updating&&sel.runs.length===1&&<label className="choosekind">نوع الحصة<select value={kind} onChange={e=>select(+e.target.value)}>{types.map((s,i)=>i===0&&sel.runs[0].km!==5?null:<option key={i} value={i}>{s}</option>)}</select></label>}
 <p>الجريات الجديدة كتدخل كجري متواصل. إلا كانت شي وحدة تيست أو سباق 5 كلم، بدّل النوع باش تدخل فحساب الرقم القياسي.</p>
 {sel.paired&&!enabled&&<label className="auto"><input type="checkbox" checked={approve} onChange={e=>allow(e.target.checked)}/>فعّل الحفظ التلقائي للجريات الجاية من هاد الاختصار فهاد المتصفح.</label>}
 {total>5000&&<p role="alert">اختار عدد أقل. السجل كيساع حتى 5000 حصة.</p>}</>}
 {problem&&<p role="alert">{problem}</p>}
 <div className="actions"><button className="link" onClick={()=>{set(undefined);err('');allow(false)}}>رجوع</button>
 {sel.known?<button className="primary" onClick={()=>analyze(sel.known!)}>شوف التحليل</button>:sel.runs.length>0?<button className="primary" disabled={!summaries.length||total>5000} onClick={confirm}><Check size={18}/>{summaries.length>1?'سجّل الاختيار':'سجّل وحلّل الحصة'}</button>:null}</div>
 </div>
 return <div className="health">
 <div className="switch"><button aria-pressed={!fileMode} onClick={()=>{tab(false);err('')}} disabled={progress>=0}><Smartphone size={17}/>اختصار الآيفون</button><button aria-pressed={fileMode} onClick={()=>{tab(true);err('')}}><FileUp size={17}/>استيراد ملف</button></div>
 {problem&&<p role="alert">{problem}</p>}
 {fileMode?<><p>جيب الجريات اللي سجّلتي بـ Runna أو Apple Watch من Apple Health. الملف كيتقرا فالجهاز ديالك، وغادي تشوف الحصص قبل الحفظ.</p>
 <ol><li>فـ <bdi>Health / Santé</bdi> ضغط على صورة الحساب ديالك، واختار <bdi>Export All Health Data</bdi>.</li><li>حفظ الملف فـ <bdi>Files</bdi>، ومن هنا اختار ملف ZIP أو الملف XML اللي فيه.</li></ol>
 <input hidden ref={file} type="file" accept=".zip,.xml,application/zip,application/xml,text/xml" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void open(f)}}/>
 {progress>=0?<div className="wait"><progress max={100} value={progress}/><span>كنقراو الملف · {progress}%</span><button className="link" onClick={()=>{abort.current?.abort();advance(-1)}}>إلغاء</button></div>:<button className="primary takefile" onClick={()=>file.current?.click()}><FileUp size={19}/>اختار ملف Apple Health</button>}
 <p className="privacy"><ShieldCheck size={18}/>غير ملخصات الجري اللي كتختار كتتحفظ فحسابك. الملف الأصلي، المسارات وباقي المعطيات الصحية كيبقاو فالجهاز.</p>
 <a href="https://support.apple.com/guide/iphone/iph5ede58c3d/ios" target="_blank" rel="noreferrer">دليل Apple لتصدير المعطيات</a>
 </>:<>
 <div className="syncstatus"><RefreshCw size={17}/>{enabled?'الحفظ التلقائي مفعّل فهاد المتصفح':'الحفظ من بعد المراجعة'}{enabled&&<button className="link" onClick={()=>toggle(false)}>وقّف</button>}</div>
 <p>خلي Runna تسجّل فـ Apple Health. حلّ هاد الصفحة فالمتصفح الرئيسي ديال الآيفون. هاد الإعداد كيتدار مرة وحدة.</p>
 <ol>
 <li>نزّل <a href="https://apps.apple.com/app/id1586435171" target="_blank" rel="noreferrer">Actions</a> وفتحو، ومن بعد صايب اختصار جديد فـ <bdi>Shortcuts / Raccourcis</bdi>.</li>
 <li>زيد <bdi>Find Workout</bdi> ديال Actions. سمح بقراية التداريب، واختار آخر حصة <bdi>Running</bdi> حسب تاريخ البداية، الأحدث أولاً، نتيجة وحدة. إلا ما كانتش نتيجة وقف الاختصار.</li>
 <li>استعمل تاريخ البداية بـ <bdi>Format Date → Custom</bdi> وبالصيغة <bdi>yyyyMMddHHmmss</bdi>. حوّل المسافة لكلم والمدة للثواني بلا وحدات.</li>
 <li>زيد <bdi>Text</bdi> ولسق فيه هاد القالب. عوّض <bdi>DATE</bdi> بالتاريخ اللي وجدتي، <bdi>KM</bdi> بالمسافة و<bdi>SEC</bdi> بالمدة من متغيرات الحصة. خلّي علامات <bdi>~</bdi> كيف ما هي.</li>
 </ol>
 {template?<div className="template"><code dir="ltr">{template}</code><button className="link" onClick={async()=>{try{await navigator.clipboard.writeText(template);copy(true)}catch{err('حدّد القالب وانسخو يدوياً.')}}}>{copied?<Check size={17}/>:<Copy size={17}/>}{copied?'تنسخ القالب':'نسخ القالب'}</button></div>:<p>إلا ما بانش القالب، حلّ الموقع فالمتصفح العادي وسمح بالتخزين المحلي.</p>}
 <details><summary>النبض والكادونس (اختياري)</summary><p>إلا كانو متوفرين فالحصة زيدهم كأرقام بهاد الترتيب <bdi>DATE~KM~SEC~HR~CAD~</bdi> وخلّي المعرّف اللي فالآخر. إلا غاب شي قياس خليه خاوي بين جوج علامات.</p></details>
 <ol start={5}><li>زيد <bdi>Open URLs</bdi> بالنص اللي وجدتي. جرّب الاختصار بيدك، تأكد من الوقت والمسافة، وفعّل الحفظ التلقائي إلا بغيتي.</li>
 <li>فـ <bdi>Automation → Apple Watch Workout</bdi> اختار <bdi>Running → End</bdi> وشغّل الاختصار. إلا تحلّ قبل ما توصل الحصة لـ Health، عاود شغلو من بعد المزامنة.</li></ol>
 <p className="privacy"><ShieldCheck size={18}/>خاص الموقع يتحلّ فنفس المتصفح. الآيفون يقدر يطلب منك تفتح القفل. ما تشاركش الرابط، فيه ملخّص الحصة وممكن يبان فتاريخ التصفح.</p>
 <p>الحفظ التلقائي كيشمل غير جريات اليوم والبارح فهاد المتصفح. إلا كانت الحصة قديمة أو الأرقام غير معتادة، كنطلبو المراجعة.</p>
 <div className="between refs"><a href="https://sindresorhus.com/actions" target="_blank" rel="noreferrer">دليل Actions</a><a href="https://support.apple.com/guide/shortcuts/apd932ff833f/ios" target="_blank" rel="noreferrer">دليل Apple</a></div>
 </>}
 </div>
}
