import {client,googleEnabled} from './auth.js';
const db = await client();
const {data: {session}} = await db.auth.getSession();
if (session?.user) {
  window.ariseToken = session.access_token;
  db.auth.onAuthStateChange((_event, next) => { window.ariseToken = next?.access_token; });
  const {data} = await db.from('student_profiles').select('name,phone').eq('user_id',session.user.id).maybeSingle();
  const form = document.querySelector('#intake');
  if (data) {
    form.elements.name.value = data.name;
    form.elements.contact.value = data.phone;
  } else {
    window.location.replace('student.html');
  }
}
else if (await googleEnabled().catch(() => false)) {
  const form = document.querySelector('#intake');
  const login = document.createElement('a');
  login.href = 'student.html';
  login.className = 'btn';
  login.textContent = 'Sign in to start an enquiry ↗';
  form.before(login);
  form.hidden = true;
}
