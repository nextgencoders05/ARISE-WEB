export async function client() {
  const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.49.1');
  return createClient(window.ARISE.url, window.ARISE.key);
}

export async function googleEnabled() {
  const response = await fetch(window.ARISE.url + '/auth/v1/settings', {
    headers: {apikey:window.ARISE.key}
  });
  return response.ok && (await response.json()).external?.google === true;
}

export async function googleSignIn(db, path) {
  if (!await googleEnabled()) {
    throw new Error('Google sign-in is awaiting activation by Arise.');
  }
  const {error} = await db.auth.signInWithOAuth({
    provider:'google',
    options:{redirectTo:new URL(path, location.href).href}
  });
  if (error) throw error;
}
