const headers = {
  'Access-Control-Allow-Origin': 'https://oualidbhd.github.io',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store'
}
const result = (status: number) => Response.json({ok:status===201},{status,headers})
Deno.serve(async req => {
  if(req.method==='OPTIONS') return new Response(null,{status:204,headers})
  if(req.method!=='POST') return result(405)
  if(req.headers.get('origin') && req.headers.get('origin')!==headers['Access-Control-Allow-Origin']) return result(403)
  try {
    if(Number(req.headers.get('content-length'))>2048) return result(400)
    const {email,password} = await req.json()
    // Only internal, non-deliverable login IDs. Never verify an actual mailbox here.
    if(typeof email!=='string'|| !/^[a-f0-9]{60}@login\.jryati\.invalid$/.test(email)
      || typeof password!=='string'||password.length<10||new TextEncoder().encode(password).length>72) return result(400)
    const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'shared'
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip))
    const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const post=(path:string,data:object)=>fetch(Deno.env.get('SUPABASE_URL')+path,{
      method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data)
    })
    const slot=await post('/rest/v1/rpc/signup_slot',{ip_key:btoa(String.fromCharCode(...new Uint8Array(bytes)))})
    if(!slot.ok) return result(503)
    if(await slot.json()!==true) return result(429)
    const response=await post('/auth/v1/admin/users',{email,password,email_confirm:true})
    if(response.ok) return result(201)
    return result(response.status===429?429:response.status>=500?503:422)
  } catch {return result(400)}
})