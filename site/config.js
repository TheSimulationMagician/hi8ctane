/*
 * Hi8ctane live settings, read by live.js.
 *
 * With supabaseUrl and publishableKey empty, the site runs as a sample: nothing anyone types is saved.
 * Fill both in (Supabase > Project Settings > API Keys) and every sign-up is saved to Supabase.
 *
 * The publishable key is made to sit in a public website. NEVER put the secret key (sb_secret_…) here.
 */
window.HI8_CONFIG = {
  // e.g. "https://abcdefghijklmnop.supabase.co"
  supabaseUrl: "https://ttpryqrjkhlthftdkhju.supabase.co",
  // e.g. "sb_publishable_…" (an older project's "anon public" key works too)
  publishableKey: "sb_publishable_mlHRnI1k_geaB4XQrUxrQg_2oh9drv6",

  // Signing in is a 6-digit code by email. It needs Supabase Auth to send email (Authentication > SMTP, e.g. with
  // Resend) and the two email texts in supabase/templates: see "Signing in" in README.md. If Supabase is set to longer
  // codes (Authentication > Email > OTP length), say how long here.
  codeLength: 6,
  // Switch on once Google is set up in Authentication > Sign In / Providers:
  // "CONTINUE WITH GOOGLE" then signs in with Google.
  google: false,

  // Open-Meteo's free API is for non-commercial use. With a paid plan (open-meteo.com/en/pricing), put its key here.
  meteoKey: ""
};
