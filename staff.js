import {client,googleSignIn} from './auth.js';
const root=document.querySelector('#tools'),rows=document.querySelector('#rows'),note=document.querySelector('#notice'),cfg=window.ARISE;
const node=(t,s)=>Object.assign(document.createElement(t),{textContent:s||''});
function button(parent,title,fn){const b=node('button',title);b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){note.textContent=e.message}finally{b.disabled=false}};parent.append(b)}
function input(parent,title,value='',opts=null,type='text'){const l=node('label',title),x=node(opts?'select':'input');if(opts)opts.forEach(o=>x.add(new Option(o,o)));else x.type=type;x.value=value??'';l.append(x);parent.append(l);return x}
async function init(){
if(!cfg.url){note.textContent='Staff access opens after the Arise Supabase account is connected.';return}
const db=await client(),{data:{user}}=await db.auth.getUser();
if(!user){button(root,'Continue with Google',()=>googleSignIn(db,'staff.html'));return}
button(root,'Sign out',async()=>{await db.auth.signOut();location.reload()});
const {data:staff,error}=await db.from('staff').select('email,role');if(error)throw error;
const role=staff.find(s=>s.email===user.email.toLowerCase())?.role;if(!role){note.textContent='This account does not have staff access.';return}const admin=role==='admin';
async function checked(query){const r=await query;if(r.error)throw r.error;return r.data}
if(admin){const link=node('a','Open Google Sheet ↗');link.href='https://docs.google.com/spreadsheets/d/1YLhz6_JxfAEEmRL6n99Q_ENRJ0DogTBq3rJ-YgoAORs/edit';root.append(link);
const roster=node('details');roster.append(node('summary','Student registrations'));root.append(roster);
const registrations=await checked(db.from('student_profiles').select('name,phone,email,created_at').order('created_at',{ascending:false}));
for(const student of registrations){const card=node('article');const call=node('a',student.phone);call.href='tel:'+student.phone;card.append(node('h3',student.name),node('p',student.email),call,node('p',new Date(student.created_at).toLocaleString()));roster.append(card)}
if(!registrations.length)roster.append(node('p','No student registrations yet.'));

const settings=node('details');settings.append(node('summary','Services, pricing & contact'));root.append(settings);
for(const p of await checked(db.from('packages').select('*').order('id'))){const a=node('article');settings.append(a);const name=input(a,'Package',p.name),desc=input(a,'Includes',p.description),price=input(a,'Starting price (₹)',p.price,null,'number');button(a,'Save package',()=>checked(db.from('packages').update({name:name.value,description:desc.value,price:price.value===''?null:Number(price.value)}).eq('id',p.id)))}
const s=await checked(db.from('settings').select('phone').single()),phone=input(settings,'WhatsApp number including country code',s.phone);button(settings,'Save number',()=>checked(db.from('settings').update({phone:phone.value||null}).eq('id',1)))}
const statuses=['New','Claimed','Contacted','Quote Sent','Confirmed','In Progress','Completed','Closed'];
const filter=input(root,'Status','All',['All',...statuses]),owner=input(root,'Assignee','All',['All',...staff.map(s=>s.email)]),deadline=input(root,'Deadline on or before','',null,'date'),due=input(root,'Follow-ups','All',['All','Due now']);
async function refresh(){const list=await checked(db.from('enquiries').select('id,details,status,owner_email,accepted_at,accepted_by,quote,acceptance,followup,revision,history,attachment,created_at').order('created_at',{ascending:false}));rows.replaceChildren();for(const e of list){const d=e.details;if(filter.value!=='All'&&filter.value!==e.status||owner.value!=='All'&&owner.value!==e.owner_email||deadline.value&&d.deadline>deadline.value||due.value==='Due now'&&(!e.followup||Date.parse(e.followup)>Date.now()))continue;
const a=node('article');rows.append(a);a.append(node('small',e.id),node('h3',d.topic||'Topic guidance'),node('p',[e.status,e.owner_email||'Unassigned',e.quote!=null?'₹'+e.quote:''].filter(Boolean).join(' · ')),node('pre',Object.entries(d).map(([k,v])=>k+' · '+v).join('\n')));
async function act(op,val){await checked(db.rpc('manage_enquiry',{eid:e.id,expected:e.revision,op,val}));await refresh()}
if(e.attachment)button(a,'View private brief',async()=>{const file=await checked(db.storage.from('arise-briefs').createSignedUrl(e.attachment,60));location.assign(file.signedUrl)});
if(admin){const assign=input(a,'Assign to',e.owner_email||staff[0].email,staff.map(s=>s.email));button(a,'Save assignment',()=>act('assign',assign.value));const follow=input(a,'Next follow-up (local time)','',null,'datetime-local');if(e.followup)a.append(node('p','Scheduled for '+new Date(e.followup).toLocaleString()));button(a,'Save follow-up',()=>act('followup',follow.value?new Date(follow.value).toISOString():''));
if(['Contacted','Quote Sent'].includes(e.status)){const q=input(a,'Quote (₹)',e.quote,null,'number');button(a,'Record sent quote',()=>act('quote',q.value))}
if(e.status==='Quote Sent'){const proof=input(a,'Student acceptance record');button(a,'Confirm accepted quote',()=>act('confirm',proof.value))}}
if(e.owner_email===user.email.toLowerCase()&&!e.accepted_at)button(a,'Accept Assignment',()=>act('accept',''));
const next={Claimed:'Contacted',Confirmed:'In Progress','In Progress':'Completed'}[e.status];if(next)button(a,'Mark '+next,()=>act('stage',next));if(!['Closed','Completed'].includes(e.status))button(a,'Close enquiry',()=>act('stage','Closed'));
const history=node('details');history.append(node('summary','Activity history'),node('pre',e.history.map(h=>[h.at,h.by,h.action,h.value,h.status].join(' · ')).join('\n')));a.append(history)}
if(!rows.children.length)rows.append(node('p','No matching enquiries.'))}
for(const f of [filter,owner,deadline,due])f.onchange=()=>refresh().catch(e=>note.textContent=e.message);await refresh()}
init().catch(e=>note.textContent=e.message);
