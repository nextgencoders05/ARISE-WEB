import {createClient} from 'npm:@supabase/supabase-js@2.49.1';
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'apikey,content-type,authorization','Access-Control-Allow-Methods':'POST,OPTIONS'};
Deno.serve(async req=>{
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers});
if(req.method==='OPTIONS')return new Response(null,{headers});
if(req.method!=='POST')return reply({error:'POST required'},405);
let uploaded='';
try{
const form=await req.formData(),s=(key:string)=>String(form.get(key)||'').trim(),key=s('key');
if(!/^[a-f0-9-]{36}$/i.test(key))return reply({error:'Invalid submission key'},400);
const d=Object.fromEntries(['name','college','department','year','category','method','contact','topicState','topic','brief','features','tech','progress','size','deadline','budget','service','drive','source','consent'].map(k=>[k,s(k)]));
d.method='Phone';
let studentId: string | null = null;
const auth = req.headers.get('Authorization');
if (auth) {
  const {data:{user},error} = await db.auth.getUser(auth.replace(/^Bearer /i,''));
  if (error || !user || user.app_metadata.provider !== 'google') return reply({error:'Sign in again to submit your enquiry.'},401);
  const {data:profile} = await db.from('student_profiles').select('name,phone').eq('user_id',user.id).maybeSingle();
  if (!profile) return reply({error:'Set up your student profile before submitting.'},400);
  studentId=user.id;
  d.name=profile.name;
  d.contact=profile.phone;
  d.email=user.email||'';
} else if (Deno.env.get('ARISE_REQUIRE_GOOGLE') === 'true') {
  return reply({error:'Sign in with Google to submit your enquiry.'},401);
}

const {data:pkg}=await db.from('packages').select('id').eq('name',d.service).maybeSingle();
if(!pkg||['name','college','department','brief'].some(k=>!d[k])||Object.values(d).some(v=>v.length>8000)||!['Have a topic','Need topic ideas'].includes(d.topicState)||(d.topicState==='Have a topic'&&!d.topic)||d.consent!=='on'||!/^\+?[0-9 ]+$/.test(d.contact)||!/^\d{8,15}$/.test(d.contact.replace(/ /g,'').replace(/^\+/,''))||!/^\d{4}-\d{2}-\d{2}$/.test(d.deadline)||!Number.isFinite(Date.parse(d.deadline))||!Number.isInteger(+d.size)||+d.size<1||!Number.isFinite(+d.budget)||+d.budget<0||(d.drive&&!/^https:\/\/(drive|docs)\.google\.com\//.test(d.drive)))return reply({error:'Check the contact details, brief, dates and project fields.'},400);
const {data:settings}=await db.from('settings').select('phone').single();
const existing=async()=> (await db.from('enquiries').select('id').eq('retry',key).filter('student_id',studentId?'eq':'is',studentId).maybeSingle()).data;
const old=await existing();if(old)return reply({...old,phone:settings?.phone});
const f=form.get('file');if(f instanceof File&&f.size){if(f.size>3145728)return reply({error:'Attachment exceeds 3 MB'},400);const b=new Uint8Array(await f.slice(0,8).arrayBuffer());const mime=b[0]===255&&b[1]===216?'image/jpeg':b.join(',')==='137,80,78,71,13,10,26,10'?'image/png':new TextDecoder().decode(b).startsWith('%PDF-')?'application/pdf':'';if(!mime)return reply({error:'Choose a PDF, PNG or JPEG'},400);const path=crypto.randomUUID();const {error}=await db.storage.from('arise-briefs').upload(path,f,{contentType:mime});if(error)throw error;uploaded=path}
const {data,error}=await db.from('enquiries').insert({retry:key,student_id:studentId,details:d,attachment:uploaded||null}).select('id').single();if(error){if(uploaded)await db.storage.from('arise-briefs').remove([uploaded]);if(error.code==='23505'){const row=await existing();if(row)return reply({...row,phone:settings?.phone})}throw error}return reply({...data,phone:settings?.phone});
}catch{return reply({error:'Could not save your enquiry. Please retry.'},503)}
});
