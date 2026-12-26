import {endpoint,publishable,publicAnon} from './config'
import {schema,type Data} from './model'

export type Session={token:string,until:number,email:string,id:string}
export type Journal={version:number,data:Data}
const encoder=new TextEncoder()
export const connectionError='ما قدرناش نتاصلو بالسيرفر. تأكد من الإنترنت وعاود جرّب.'
export const expired='سالات الجلسة. عاود دخل لحسابك.'
export class Notice extends Error {}
async function identifier(email:string){
  const hash=await crypto.subtle.digest('SHA-256',encoder.encode(email.trim().toLowerCase()))
  return Array.from(new Uint8Array(hash).slice(0,30),v=>v.toString(16).padStart(2,'0')).join('')+'@login.jryati.invalid'
}
async function request(path:string,method:string,body?:unknown,token?:string){
  const response=await fetch(endpoint+path,{method,signal:AbortSignal.timeout(20000),cache:'no-store',
    headers:{apikey:token===publicAnon?publicAnon:publishable,...(token?{Authorization:'Bearer '+token}:{}),
    'Content-Type':'application/json',...(path.startsWith('/rest/')?{Prefer:'return=representation'}:{})},
    body:JSON.stringify(body)})
  if(response.status===429)throw new Notice('محاولات كثيرة. تسنّى شوية وعاود جرّب.')
  if(response.status>=500)throw new Notice(connectionError)
  return response
}
export async function authenticate(email:string,password:string,register:boolean):Promise<Session>{
  if(encoder.encode(password).length>72)throw new Notice('كلمة السر طويلة بزاف. نقص منها شوية.')
  const credentials={email:await identifier(email),password}
  if(register){
    const signup=await request('/functions/v1/jryati-signup','POST',credentials,publicAnon)
    if(!signup.ok)throw new Notice('ما قدرناش نصايبو الحساب. إلا كنتي مسجّل، جرّب الدخول.')
  }
  const login=await request('/auth/v1/token?grant_type=password','POST',credentials)
  if(!login.ok)throw new Notice(register?'تصايب الحساب. جرّب تدخل بالإيميل وكلمة السر.':'الإيميل أو كلمة السر ما صحيحاش.')
  const v=await login.json()
  if(!v.access_token||!v.user?.id||!v.expires_in)throw new Notice(connectionError)
  return {token:v.access_token,id:v.user.id,email,until:Date.now()+v.expires_in*1000-15000}
}
export async function signOut(session:Session){
  await request('/auth/v1/logout?scope=local','POST',undefined,session.token).catch(()=>{})
}
export async function journal(session:Session,change?:Journal):Promise<Journal>{
  const conflict='السجل تبدّل فجهاز آخر. عاود دخل قبل ما تعدّل باش ما تضيعش التغييرات.'
  if(Date.now()>=session.until)throw new Notice(expired)
  const update=change&&change.version>0
  const path='/rest/v1/journals?select=version,data'+(update?'&version=eq.'+change.version:'')
  const result=await request(path,change?(update?'PATCH':'POST'):'GET',
    change?{version:change.version+1,data:change.data}:undefined,session.token)
  if(result.status===401)throw new Notice(expired)
  if(result.status===409)throw new Notice(conflict)
  if(!result.ok)throw new Notice(connectionError)
  const rows=await result.json()
  if(rows.length===0&&!change)return {version:0,data:{days:3,goals:[1500,1200],routine:[4,2],runs:[]}}
  if(rows.length!==1)throw new Notice(conflict)
  return {version:rows[0].version,data:schema.parse(rows[0].data)}
}
