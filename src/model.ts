import {z} from 'zod'
export const types=['تيست 5 كلم','سباق','تيمبو','إنترفالات','جري خفيف','جري طويل','جري متواصل','جري متنوع']
export function today(){return new Intl.DateTimeFormat('sv-SE',{}).format(new Date())}
const entry=z.object({
 id:z.string().regex(/^[a-zA-Z0-9-]{1,60}$/),date:z.string().date().refine(d=>d<=today()),kind:z.number().int().min(0).max(types.length-1),
 km:z.number().min(.01).max(500), sec:z.number().int().positive().max(359999),
 hr:z.number().int().min(1).max(300).nullable(),cad:z.number().int().min(1).max(400).nullable(),
 injury:z.string().max(250),notes:z.string().max(750)
}).refine(r=>(r.kind!==0||r.km===5)&&r.sec/r.km>=1)
export const schema=z.object({
 runs:z.array(entry).max(5000).refine(a=>a.length===new Set(a.map(r=>r.id)).size),
 days:z.number().int().min(1).max(7),goals:z.array(z.number().int().min(60).max(35999)).min(1).max(8).refine(gs=>gs.every((v,i)=>!i||v<gs[i-1])),
 routine:z.array(z.number().int().min(0).max(types.length-1)).max(types.length).refine(a=>a.length===new Set(a).size)
})
export type Data=z.infer<typeof schema>
export type Run=z.infer<typeof entry>
export function clock(n:number){const s=Math.round(Math.abs(n));return ((s>=3600?Math.floor(s/3600)+':':'')+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0'))}
export function parse(t:string){if(!/^(?:\d{1,2}:)?\d{1,2}:[0-5]\d$/.test(t.trim()))return 0;const p=t.trim().split(':').map(Number);if(p.length===3&&p[1]>=60)return 0;return p.reduce((v,k)=>60*v+k,0)}
export const pace=(r:Run)=>r.sec/r.km
export const isTest=(r:Run)=>r.km===5&&(r.kind===0||r.kind===1)
export const fastest=(a:Run[])=>a.reduce<Run|undefined>((b,r)=>!b||r.sec<b.sec?r:b,undefined)
export const sortRuns=(a:Run[])=>[...a].sort((a,b)=>a.date.localeCompare(b.date))
export const months='يناير فبراير مارس أبريل ماي يونيو يوليوز غشت شتنبر أكتوبر نونبر دجنبر'.split(' ')
export const dateText=(d:string,year=true)=>Number(d.slice(8))+' '+months[Number(d.slice(5,7))-1]+(year?' '+d.slice(0,4):'')
export const daysBetween=(a:string,b:string)=>(Date.parse(a)-Date.parse(b))/86400000
export function progress(start:number,best:number,goal:number){return best<=goal?100:Math.min(99,Math.max(0,Math.round((start-best)/(start-goal)*100)))}
export function estimate(runs:Run[],now:string){
 const a=sortRuns(runs).filter(r=>isTest(r)&&daysBetween(now,r.date)<=60).slice(-3)
 const t=a.map(r=>r.sec).sort((a,b)=>a-b)
 return {a,time:t.length?(t[Math.floor((t.length-1)/2)]+t[Math.floor(t.length/2)])/2:null}
}
