import {client, googleSignIn, androidApp} from './auth.js';
const $=id=>document.getElementById(id);
const cfg=window.ARISE;
const views=['signin','profile','dashboard','enquiry','projects','support'];
const form=$('profile-form'), enquiry=$('enquiry-form');
const steps=[...enquiry.querySelectorAll('fieldset')];
const email=cfg.email||'arisemarketingagencyofficial@gmail.com';
const fallback='arise-logo.svg';
let db,user,profile,records=[],stage=0,photoBlob=null,removePhoto=false,previewUrl=null,reference=null,submitting=false,draftStarted=false,retry=crypto.randomUUID();
function notice(s=''){ $('notice').textContent=s; }
function checked(r){if(r.error)throw new Error(r.error.message);return r.data;}
function complete(){return Boolean(profile?.name&&profile?.phone&&profile?.college&&profile?.department&&profile?.study_year);}
function text(tag,value,cls){const el=document.createElement(tag);el.textContent=value??'';if(cls)el.className=cls;return el;}
function avatar(src){for(const id of ['avatar','dash-avatar']){$(id).src=src||fallback;$(id).onerror=()=>{$(id).onerror=null;$(id).src=fallback;};}}
function closeDialogs(){for(const id of ['success','contact'])if($(id).open)$(id).close();}
function show(view,{push=true}={}){
  if(!user)view='signin';else if(!complete()||view==='signin')view=complete()?'dashboard':'profile';
  if(!views.includes(view))view=user?'dashboard':'signin';
  closeDialogs();views.forEach(v=>$(v).hidden=v!==view);$('portal-nav').hidden=!complete();$('logout').hidden=!user;
  document.querySelectorAll('#portal-nav [data-go]').forEach(b=>{b.classList.toggle('active',b.dataset.go===view);if(b.dataset.go===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  if(view==='enquiry'&&!draftStarted){prefill();draftStarted=true;setStage(0);}
  if(view==='projects'||view==='dashboard')refresh().catch(e=>notice(e.message));
  if(view==='profile')$('profile-title').textContent=complete()?'Edit your profile':'Create your profile';
  if(push&&location.hash!=='#'+view)history.pushState(null,'','#'+view);
  window.scrollTo({top:0,behavior:'instant'});
}
function setStage(n){stage=n;steps.forEach((s,i)=>s.hidden=s.disabled=i!==n);$('step-label').textContent='Step '+(n+1)+' of 4';$('progress').value=n+1;$('previous').hidden=n===0;$('next').hidden=n===3;$('submit').hidden=n!==3;if(n===3)review();}
function prefill(){for(const [k,v] of Object.entries({name:profile.name,email:user.email,contact:profile.phone,college:profile.college,department:profile.department,year:profile.study_year}))enquiry.elements[k].value=v||'';}
function review(){const box=$('review');box.replaceChildren();const labels={name:'Name',email:'Email',contact:'Phone',college:'College',department:'Department',year:'Year',category:'Category',topicState:'Topic status',topic:'Project title',tech:'Technology',service:'Support',size:'Team size',brief:'Description',features:'Additional requirements',budget:'Budget (₹)',deadline:'Deadline',file:'Attachment'};for(const [k,label] of Object.entries(labels)){const el=enquiry.elements[k];const val=k==='file'?el.files[0]?.name:el.value;const row=text('div','','review-row');row.append(text('strong',label),text('span',val||'Not specified'));box.append(row);}}
function status(s){return ({New:'Pending',Claimed:'Under Review',Contacted:'Under Review','Quote Sent':'Quotation Sent',Closed:'Cancelled'})[s]||s;}
function projectCard(r){const card=text('article','','panel');card.append(text('span',status(r.status),'status'),text('h2',r.topic||'Topic guidance'),text('p',r.id,'project-id'),text('p','Submitted '+(r.created_at?new Date(r.created_at).toLocaleDateString():'—')+' · Deadline '+(r.deadline||'Not specified')),text('p',r.service||''),text('p',r.brief||''));if(r.quote!=null)card.append(text('p','Quote: ₹'+Number(r.quote).toLocaleString('en-IN')));const b=text('button','Contact support ↗','ghost');b.onclick=()=>openContact({id:r.id,topic:r.topic});card.append(b);return card;}
async function refresh(){records=checked(await db.rpc('my_arise_projects_v2'))||[];$('count').textContent=records.length+' project '+(records.length===1?'enquiry':'enquiries');$('history').replaceChildren(...records.map(projectCard));$('recent').replaceChildren(...records.slice(0,2).map(r=>text('p',(r.topic||'Topic guidance')+' · '+status(r.status))));if(!records.length){$('history').append(text('p','No enquiries yet. Start a new project from Home.'));$('recent').append(text('p','Your latest project updates will appear here.'));}}
async function loadProfile(){profile=checked(await db.from('student_profiles').select('name,phone,email,college,department,study_year,avatar_path').eq('user_id',user.id).maybeSingle());const meta=user.user_metadata||{};const values={name:profile?.name||meta.full_name||meta.name||'',email:user.email||'',phone:profile?.phone||'',college:profile?.college||'',department:profile?.department||'',year:profile?.study_year||''};for(const [k,v] of Object.entries(values))form.elements[k].value=v;$('welcome').textContent='Hi, '+(values.name||'student')+'.';let src=profile?fallback:(typeof meta.avatar_url==='string'&&meta.avatar_url.startsWith('https://')?meta.avatar_url:fallback);if(profile?.avatar_path){const r=await db.storage.from('arise-avatars').createSignedUrl(profile.avatar_path,3600);if(!r.error)src=r.data.signedUrl;}avatar(src);}
async function crop(file){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12000000)throw new Error('Choose a JPG, PNG or WebP photo under 12 MB.');const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const size=Math.min(img.naturalWidth,img.naturalHeight);if(!size)throw new Error('Invalid image');const c=document.createElement('canvas');c.width=c.height=512;c.getContext('2d').drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,512,512);return await new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('Could not process photo')),'image/jpeg',.9));}finally{URL.revokeObjectURL(url);}}
$('photo').onchange=async()=>{try{if(!$('photo').files[0])return;photoBlob=await crop($('photo').files[0]);removePhoto=false;if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(photoBlob);avatar(previewUrl);notice('Photo ready to save.');}catch(e){notice(e.message);}};
$('remove-photo').onclick=()=>{photoBlob=null;removePhoto=true;$('photo').value='';if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;avatar(fallback);notice('Save your profile to remove the photo.');};
form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button[type=submit]');if(button.disabled)return;button.disabled=true;notice('Saving your profile…');try{const path=user.id+'/avatar.jpg';if(photoBlob)checked(await db.storage.from('arise-avatars').upload(path,photoBlob,{upsert:true,contentType:'image/jpeg'}));const hasPhoto=Boolean(photoBlob||(!removePhoto&&profile?.avatar_path));checked(await db.rpc('save_arise_profile_v2',{p_name:form.elements.name.value,p_phone:form.elements.phone.value,p_college:form.elements.college.value,p_department:form.elements.department.value,p_year:form.elements.year.value,p_avatar:hasPhoto}));if(removePhoto&&profile?.avatar_path){const result=await db.storage.from('arise-avatars').remove([path]);if(result.error)notice('Profile saved; photo cleanup could not be completed.');}photoBlob=null;removePhoto=false;$('photo').value='';if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;await loadProfile();prefill();show('dashboard');notice('Profile saved.');}catch(err){notice(err.message);}finally{button.disabled=false;}};
$('next').onclick=()=>{if(enquiry.reportValidity()){if(stage===1&&enquiry.elements.file.files[0]?.size>3145728){notice('Attachment must be under 3 MB.');return;}notice();setStage(stage+1);}};
$('previous').onclick=()=>{if(stage>0)setStage(stage-1);};
enquiry.elements.topicState.onchange=()=>{enquiry.elements.topic.required=enquiry.elements.topicState.value==='Have a topic';};
enquiry.onsubmit=async e=>{e.preventDefault();if(stage!==3||submitting)return;submitting=true;$('submit').disabled=true;notice('Submitting your enquiry…');try{steps.forEach(s=>s.disabled=false);const data=new FormData(enquiry);steps.forEach((s,i)=>s.disabled=i!==stage);data.set('key',retry);data.set('source','Student portal');const session=checked(await db.auth.getSession()).session;if(!session)throw new Error('Please sign in again.');const response=await fetch(cfg.url+'/functions/v1/arise-intake',{method:'POST',headers:{apikey:cfg.key,Authorization:'Bearer '+session.access_token},body:data});const result=await response.json();if(!response.ok||!result.id)throw new Error(result.error||'Enquiry could not be saved. Please retry.');reference={id:result.id,topic:data.get('topic'),name:data.get('name'),college:data.get('college'),department:data.get('department')};$('reference').textContent='Reference: '+result.id;enquiry.reset();enquiry.elements.topic.required=true;draftStarted=false;retry=crypto.randomUUID();show('dashboard');notice();$('success').showModal();}catch(err){notice(err.message);}finally{submitting=false;$('submit').disabled=false;}};
function openContact(ref=null){const r=ref||reference;closeDialogs();$('contact-email').textContent=email;const subject=r?'Urgent Project Enquiry – '+r.id:'ARISE Project Support';const body=['Hello ARISE Team,','',r?'I have submitted a project enquiry and would like to discuss my requirements immediately.':'I would like assistance with my project.','','Student Name: '+(r?.name||profile?.name||''),'College: '+(r?.college||profile?.college||''),'Department: '+(r?.department||profile?.department||''),'Project Title: '+(r?.topic||''),'Enquiry Reference ID: '+(r?.id||''),'','Please contact me regarding my project requirements.','','Thank you.'].join('\n');$('mail').href='mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);$('contact').showModal();}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{if(submitting)return;notice();show(b.dataset.go);});
document.querySelectorAll('[data-contact]').forEach(b=>b.onclick=()=>openContact(b.closest('#success')?reference:null));
$('close-contact').onclick=()=>{$('contact').close();if(reference&&!draftStarted&&location.hash==='#enquiry')show('dashboard');};
$('copy-email').onclick=async()=>{try{await navigator.clipboard.writeText(email);$('copy-email').textContent='Copied!';setTimeout(()=>$('copy-email').textContent='Copy Email Address',1500);}catch{notice('Copy this address: '+email);}};
$('logout').onclick=async()=>{try{checked(await db.auth.signOut());location.replace(location.pathname);}catch(e){notice(e.message);}};
$('google').onclick=async()=>{try{$('google').disabled=true;await googleSignIn(db,'student.html');}catch(e){notice(e.message);$('google').disabled=false;}};
window.addEventListener('popstate',()=>show(location.hash.slice(1),{push:false}));
async function init(){const raw=new URLSearchParams(location.hash.slice(1));const query=new URLSearchParams(location.search);const oauthError=raw.get('error_description')||query.get('error_description');db=await client();await db.auth.getSession();const result=await db.auth.getUser();user=result.data?.user||null;if(!user){show('signin');notice(oauthError||'Sign in to get started.');return;}await loadProfile();const packages=checked(await db.from('packages').select('name').order('id'));enquiry.elements.service.replaceChildren(...packages.map(p=>new Option(p.name,p.name)));if(!packages.length)notice('Services are currently unavailable.');else notice();const requested=location.hash.slice(1);show(complete()?(views.includes(requested)&&requested!=='signin'?requested:'dashboard'):'profile');}
const callbackCode=new URLSearchParams(location.search).get('code');
if(callbackCode&&!androidApp){
  $('signin').hidden=false;$('google').hidden=true;notice('Google sign-in is ready. Return to the ARISE Android app to finish signing in.');
  const button=text('a','Return to ARISE app ↗','btn');
  button.href='arise-project://auth/callback?code='+encodeURIComponent(callbackCode);
  $('signin').append(button);
}else{
  init().catch(e=>{
    console.error('ARISE portal startup failed:',e.message);
    views.forEach(v=>$(v).hidden=true);
    $('portal-nav').hidden=true;
    $('logout').hidden=!user;
    const panel=text('section','','panel');
    panel.setAttribute('role','alert');
    panel.append(text('h2','Unable to load your account'),text('p','Your information is safe. Please retry loading the portal. If the problem continues, contact ARISE support.'));
    const retryButton=text('button','Retry loading ↗');retryButton.onclick=()=>location.reload();
    const actions=text('div','','stack');actions.append(retryButton);
    const support=text('a','Contact ARISE support','btn');support.href='mailto:'+email;actions.append(support);
    if(user){const out=text('button','Sign out','ghost');out.onclick=()=> $('logout').click();actions.append(out);}
    panel.append(actions);$('notice').after(panel);notice('');
  });
}
