import {client, googleSignIn} from './auth.js';

const db = await client();
const notice = document.querySelector('#notice');
const profile = document.querySelector('#profile-form');
const show = (id, visible) => document.getElementById(id).hidden = !visible;
const {data: {user}} = await db.auth.getUser();

if (!user) {
  show('signin', true);
  document.querySelector('#google').onclick = () => googleSignIn(db, 'student.html')
    .catch(error => notice.textContent = error.message);
} else {
  show('profile', true);
  document.querySelector('#logout').onclick = async () => {
    await db.auth.signOut();
    location.reload();
  };
  async function load() {
    const {data, error} = await db.from('student_profiles').select('name,phone').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    profile.elements.displayName.value = data?.name ?? user.user_metadata.full_name ?? '';
    profile.elements.phone.value = data?.phone ?? '';
    document.querySelector('#welcome').textContent = data ? 'Hi, ' + data.name + '.' : 'Set up your profile.';
    show('projects', Boolean(data));
    if (!data) return;
    const result = await db.rpc('my_arise_enquiries');
    if (result.error) throw result.error;
    const history = document.querySelector('#history');
    history.replaceChildren();
    for (const record of result.data) {
      const card = document.createElement('article');
      card.textContent = [record.topic || 'Topic guidance', record.id, record.status].join(' · ');
      history.append(card);
    }
    if (!history.children.length) history.textContent = 'Your submitted enquiries will appear here.';
  }
  profile.onsubmit = async event => {
    event.preventDefault();
    const button = profile.querySelector('button');
    button.disabled = true;
    try {
      const {error} = await db.rpc('save_student_profile', {display_name:profile.elements.displayName.value,callback_phone:profile.elements.phone.value});
      if (error) throw error;
      await load();
      notice.textContent = 'Profile saved.';
    } catch (error) { notice.textContent = error.message; }
    finally { button.disabled = false; }
  };
  await load().catch(error => notice.textContent = error.message);
}
