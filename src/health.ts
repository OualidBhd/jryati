import {type Run,schema,parse,pace,daysBetween,today} from './model'

// Only the selected running summaries leave the browser. No GPS, identity or raw samples.
const numeric=(s='')=>Number(s.trim().replace(',','.'))
const rounded=(n:number,limit:number)=>n>=1&&n<=limit?Math.round(n):null
function make(stamp:string,km:number,sec:number,hr:number,cad:number,derived=false):Run{
 const found=/^(\d{4})(\d{2})(\d{2})([01]\d|2[0-3])([0-5]\d)([0-5]\d)$/.exec(stamp)
 if(!found||Number(found[1])<1970)throw Error('date')
 const date=found[1]+'-'+found[2]+'-'+found[3]
 const r:Run={id:'ah-'+stamp,date,km:+km.toFixed(2),sec:Math.round(sec),kind:6,
 hr:rounded(hr,300),cad:rounded(cad,400),injury:'',notes:'Apple Health · '+found[4]+':'+found[5]+(derived&&rounded(cad,400)?'\nالكادونس تقريبية، تحسبات من عدد الخطوات والمدة.':'')}
 return schema.shape.runs.parse([r])[0]
}
export function readLink(hash:string){
 if(hash.length>600||!hash.startsWith('#run='))throw Error('link')
 const parts=decodeURIComponent(hash.slice(5)).split('~')
 if(parts.length<3||parts.length>6)throw Error('format')
 const [stamp,dist,time,hr,cad,device]=parts
 const len=/^(\d+(?:[.,]\d+)?)\s*(km|mi|m)?$/i.exec(dist.trim())
 if(!len)throw Error('units')
 const unit=len[2]?.toLowerCase()
 const km=numeric(len[1])*(unit==='m'?.001:unit==='mi'?1.609344:1)
 const sec=time.includes(':')?parse(time):numeric(time.replace(/\s*s$/i,''))
 const opt=(s:string)=>numeric((s||'').replace(/\s*(?:bpm|spm)$/i,''))
 const run=make(stamp,km,sec,opt(hr),opt(cad))
 if(!!hr&&!run.hr||!!cad&&!run.cad)throw Error('metric')
 return {run,device}
}
export const recent=(r:Run)=>daysBetween(today(),r.date)<=1&&pace(r)>=90&&pace(r)<=1200&&r.km<=100
export function duplicate(r:Run,other:Run){
 if(r.id===other.id)return true
 if(r.date!==other.date)return false
 if(r.id.startsWith('ah-')&&other.id.startsWith('ah-')){
 const s=(a:string)=>+a.slice(-6,-4)*3600+(+a.slice(-4,-2))*60+(+a.slice(-2))
 if(Math.abs(s(r.id)-s(other.id))>90)return false
 }
 return Math.abs(r.sec-other.sec)<=Math.max(20,r.sec*.012)&&Math.abs(r.km-other.km)<=Math.max(.06,r.km*.01)
}
export function uniqueRuns(raw:Run[],history:Run[]){
 const runs:Run[]=[]
 for(const r of raw){
 if(history.some(a=>duplicate(a,r)))continue
 const i=runs.findIndex(a=>duplicate(a,r))
 if(i<0)runs.push(r)
 else if(+(!!r.hr)+Number(!!r.cad)>Number(!!runs[i].hr)+Number(!!runs[i].cad))runs[i]=r
 }
 return runs.sort((a,b)=>b.id.localeCompare(a.id))
}

const MAX=2_000_000_000
// Locate only the Health export in the central directory. Never extract paths or other files.
async function source(file:Blob){
 const part=async (start:number,n:number)=>new DataView(await file.slice(start,start+n).arrayBuffer())
 const start=await part(0,4)
 if(start.byteLength<4)throw Error('file')
 if(start.getUint32(0,true)!==0x04034b50)return {stream:file.stream(),length:file.size}
 const footer=await part(Math.max(0,file.size-65557),65557)
 for(let i=footer.byteLength-22;i>=0;i--){
 if(footer.getUint32(i,true)!==0x06054b50)continue
 const size=footer.getUint32(i+12,true),offset=footer.getUint32(i+16,true)
 if(size>32000000||size+offset>file.size)throw Error('index')
 const dir=await part(offset,size)
 for(let j=0;j+46<=dir.byteLength;){
 if(dir.getUint32(j,true)!==0x02014b50)throw Error('directory')
 const method=dir.getUint16(j+10,true),zipped=dir.getUint32(j+20,true),length=dir.getUint32(j+24,true)
 const n=dir.getUint16(j+28,true),extra=dir.getUint16(j+30,true),note=dir.getUint16(j+32,true)
 const name=new TextDecoder().decode(new Uint8Array(dir.buffer,j+46,n))
 if(/(^|\/)(export|exportation|exportieren|exportaci[oó]n|esportazione|exportar|exportação|تصدير)\.xml$/iu.test(name)&&!name.startsWith('__MACOSX/')){
 const local=dir.getUint32(j+42,true),header=await part(local,30)
 if(header.getUint32(0,true)!==0x04034b50||length>MAX||dir.getUint16(j+8,true)&1)throw Error('zip')
 const pos=local+30+header.getUint16(26,true)+header.getUint16(28,true)
 if(pos+zipped>offset)throw Error('size')
 const stream=file.slice(pos,pos+zipped).stream()
 if(!method)return {stream,length}
 if(method===8)return {stream:stream.pipeThrough(new DecompressionStream('deflate-raw')),length}
 throw Error('zip')
 }
 j+=46+n+extra+note
 }
 break
 }
 throw Error('missing')
}
function workout(block:string){
 const header=block.slice(0,block.indexOf('>')+1)
 const attr=(s:string,k:string)=>new RegExp('\\s'+k+'="([^"]*)"').exec(s)?.[1]||''
 const stamp=attr(header,'startDate').slice(0,19).replace(/[-: T]/g,'')
 const stats=Array.from(block.matchAll(/<WorkoutStatistics\s[^>]*>/g),m=>m[0])
 const find=(k:string)=>stats.find(s=>attr(s,'type')==='HKQuantityTypeIdentifier'+k)||''
 const dist=find('DistanceWalkingRunning')
 const unit=attr(dist,'unit')||attr(header,'totalDistanceUnit')
 const convert:Record<string,number>={km:1,mi:1.609344,m:.001,yd:.0009144,ft:.0003048}
 const km=numeric(attr(dist,'sum')||attr(header,'totalDistance'))*convert[unit]
 const duration:Record<string,number>={s:1,sec:1,min:60,h:3600,hr:3600}
 const sec=numeric(attr(header,'duration'))*duration[attr(header,'durationUnit')]
 const hr=numeric(attr(find('HeartRate'),'average'))
 const cad=numeric(attr(find('RunningCadence'),'average'))
 const steps=numeric(attr(find('StepCount'),'sum'))
 return make(stamp,km,sec,hr,cad||steps*60/sec,!cad&&steps>0)
}
export async function readApple(file:Blob,onProgress:(pct:number)=>void,signal:AbortSignal){
 const {stream,length}=await source(file)
 if(!length||length>MAX)throw Error('size')
 const reader=stream.getReader(),decoder=new TextDecoder(),runs:Run[]=[]
 let buffer='',bytes=0,invalid=0,last=0,reading=false
 try{
 while(true){
 if(signal.aborted)throw Error('aborted')
 const chunk=await reader.read()
 if(chunk.done)break
 bytes+=chunk.value.byteLength
 if(bytes>length)throw Error('size')
 buffer+=decoder.decode(chunk.value,{stream:true})
 while(buffer){
 if(!reading){
 const index=buffer.search(/<Workout\s/)
 if(index<0){buffer=buffer.slice(-12);break}
 buffer=buffer.slice(index);reading=true
 }
 const end=buffer.indexOf('>')
 if(end<0)break
 const stop=buffer[end-1]==='/'?end+1:buffer.indexOf('</Workout>')+10
 if(stop<end+1)break
 const block=buffer.slice(0,stop)
 if(block.slice(0,end).includes('workoutActivityType="HKWorkoutActivityTypeRunning"')){
 try{runs.push(workout(block))}catch{invalid++}
 }
 buffer=buffer.slice(stop);reading=false
 }
 if(buffer.length>6000000||runs.length>15000)throw Error('large')
 if(Date.now()-last>80){onProgress(Math.floor(bytes*100/length));await new Promise(r=>setTimeout(r,0));last=Date.now()}
 }
 if(bytes!==length||reading)throw Error('incomplete')
 return {runs,invalid}
 }finally{await reader.cancel().catch(()=>{})}
}

// Re-import can fill gaps only after preview. Keep the runner's record and notes intact.
export function previewRuns(raw:Run[],history:Run[]){
 const updates:Run[]=[]
 const fresh=uniqueRuns(raw,history)
 for(const old of history){
 if(old.hr&&old.cad)continue
 const candidates=raw.filter(r=>duplicate(old,r))
 const matched=candidates.find(r=>r.id===old.id)??(candidates.length===1?candidates[0]:undefined)
 if(!matched||(!matched.hr||old.hr)&&(!matched.cad||old.cad))continue
 if(matched.id!==old.id&&history.filter(r=>duplicate(r,matched)).length!==1)continue
 const note='الكادونس تقريبية، تحسبات من عدد الخطوات والمدة.'
 const derived=!old.cad&&matched.cad&&matched.notes.includes('الكادونس تقريبية')
 const notes=derived&&!old.notes.includes(note)?[old.notes,note].filter(Boolean).join('\n'):old.notes
 updates.push({...old,hr:old.hr??matched.hr,cad:old.cad??(notes.length<=750?matched.cad:null),notes:notes.length<=750?notes:old.notes})
 }
 return [...fresh,...updates.filter(r=>{const old=history.find(a=>a.id===r.id)!;return r.hr!==old.hr||r.cad!==old.cad})]
}
export function applyRuns(history:Run[],selected:Run[]){
 const byId=new Map(selected.map(r=>[r.id,r]))
 const old=new Set(history.map(r=>r.id))
 return [...history.map(r=>byId.get(r.id)??r),...selected.filter(r=>!old.has(r.id))]
}
