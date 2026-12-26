import {createRoot} from 'react-dom/client'
import {useEffect,useState,type FormEvent} from 'react'
import {Eye,EyeOff,Mail,LockKeyhole,ArrowLeft} from 'lucide-react'
import App from './page'
import {authenticate,signOut,connectionError,Notice,expired,type Session} from './account'

function Gate(){
 const [account,setAccount]=useState<Session|null>(null)
 const [register,switchMode]=useState(false),[visible,show]=useState(false)
 const [pending,lock]=useState(false),[message,notify]=useState(''),[email,edit]=useState('')
 function leave(reason=''){
  if(account)void signOut(account)
  setAccount(null);switchMode(false);edit('');show(false);notify(reason)
 }
 useEffect(()=>{
  if(!account)return
  const check=()=>{if(Date.now()>=account.until)leave(expired)}
  const timer=setTimeout(check,Math.max(0,account.until-Date.now()+100))
  const hide=()=>leave()
  window.addEventListener('pagehide',hide)
  document.addEventListener('visibilitychange',check)
  return ()=>{clearTimeout(timer);window.removeEventListener('pagehide',hide);document.removeEventListener('visibilitychange',check)}
 },[account])
 async function enter(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(pending)return
  const form=new FormData(e.currentTarget),password=String(form.get('password'))
  if(register&&password!==form.get('confirm')){notify('كلمتي السر ما متطابقينش.');return}
  lock(true);notify('')
  try{
   const next=await authenticate(email.trim(),password,register)
   setAccount(next);show(false)
  }catch(error){notify(error instanceof Notice?error.message:connectionError)}
  finally{lock(false)}
 }
 if(account)return <App key={account.id} account={account} logout={()=>leave()}/>
 return <main className="gate">
  <section className="entry">
   <div className="entryForm">
    <div className="brand row"><img width="42" alt="" src="./favicon.svg"/>جريتي</div>
    <h1>{register?'صايب حسابك':'مرحبا برجوعك'}</h1>
    <p>{register?'سجّل باش تتابع حصصك من أي جهاز.':'دخل لحسابك باش تشوف الحصص ديالك.'}</p>
    <form onSubmit={enter} key={String(register)}>
     <fieldset disabled={pending}>
      <label>الإيميل<span><Mail size={18}/><input autoComplete="username" type="email" autoCapitalize="none" maxLength={254} placeholder="name@example.com" value={email} onChange={e=>edit(e.target.value)} required/></span></label>
      <label>كلمة السر<span><LockKeyhole size={18}/><input name="password" type={visible?'text':'password'} required minLength={register?10:1} autoComplete={register?'new-password':'current-password'} placeholder={register?'على الأقل 10 حروف':'••••••••••'}/><button type="button" aria-label={visible?'خبّي كلمة السر':'بيّن كلمة السر'} onClick={()=>show(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></span></label>
      {register&&<><label>عاود كلمة السر<span><LockKeyhole size={18}/><input name="confirm" type={visible?'text':'password'} required autoComplete="new-password" placeholder="••••••••••"/></span></label>
      <p className="signupNote">الإيميل غير للدخول، بلا تأكيد ولا استرجاع بالبريد. حفظ كلمة السر فبلاصة آمنة.</p>
      <label className="accept"><input required type="checkbox"/>موافق نخزّن حصصي ومعطياتي الصحية اللي كنزيد فحسابي على Supabase فألمانيا.</label></>}
      {message&&<p role="alert">{message}</p>}
      <button className="primary">{pending?'لحظة…':register?'صايب الحساب':'دخول'}<ArrowLeft size={19}/></button>
     </fieldset>
    </form>
    <div className="switchMode">{register?'عندك حساب؟':'باقي ما عندك حساب؟'} <button disabled={pending} className="link" onClick={()=>{switchMode(!register);notify('');show(false)}}>{register?'دخل من هنا':'صايب حساب'}</button></div>
   </div>
   <div className="entryImage"><strong>كل جرية كتقرّبك لهدفك.</strong><span>تبع الريتم ديالك، قارن الحصص وشوف التطوّر ديالك فـ 5 كلم.</span></div>
  </section>
 </main>
}
createRoot(document.getElementById('root')!).render(<Gate/>)
