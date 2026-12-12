# Arise Project Support on GitHub Pages

1. Extract this ZIP.
2. Upload the extracted files to the root of your GitHub repository. Place index.html directly in the root.
3. Open Settings → Pages. Under Build and deployment, choose Deploy from a branch.
4. Pick main and /(root), then Save. Use the URL shown by GitHub Pages.

The frontend points to the existing Arise Supabase project and its enquiry function.
Only the Supabase publishable browser key is bundled. Keep Google credentials in Supabase.

## Google login on the new URL

In Arise Supabase → Authentication → URL Configuration → Redirect URLs, add both exact URLs:

- https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/student.html
- https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/staff.html

Use the actual GitHub Pages URL as the base. For a username.github.io repository, omit the repository segment.

In Google Cloud → Google Auth Platform → Clients, add https://YOUR-USERNAME.github.io
as an authorized JavaScript origin. The Google OAuth redirect URI is
https://fzlyxouegneomurblgmw.supabase.co/auth/v1/callback.
In Supabase → Authentication → Sign In / Providers → Google, enable the provider and save
the Google Web OAuth client credentials if the provider still needs activation.

When the app is in Google testing mode, use a test account listed under Google Cloud → Audience.
Use arisemarketingagencyofficial@gmail.com for the Arise staff dashboard.
Google Sheets and email alerts depend on the existing backend integration and its Google authorization.
