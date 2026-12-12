export const androidApp = navigator.userAgent.includes('AriseAndroid/');
export async function client() {
  const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.49.1');
  return createClient(window.ARISE.url, window.ARISE.key, androidApp?{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}}:undefined);
}
export async function googleEnabled() {
  const response = await fetch(window.ARISE.url + '/auth/v1/settings', {headers:{apikey:window.ARISE.key}});
  return response.ok && (await response.json()).external?.google === true;
}
export async function googleSignIn(db,path) {
  if (!await googleEnabled()) throw new Error('Google sign-in is awaiting activation by Arise.');
  const redirectTo=new URL(androidApp?'student.html':path,location.href).href;
  const {data,error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo,...(androidApp?{skipBrowserRedirect:true}:{})}});
  if(error)throw error;
  if(androidApp){if(!data?.url)throw new Error('Could not open Google sign-in.');location.assign(data.url);}
}
