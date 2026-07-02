const { createClient } = require('@supabase/supabase-js');

// Supabase client used only to validate a user's access token.
const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY)
    : null;

function allowedEmails() {
  return (process.env.ALLOWED_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

// Verifies the Supabase bearer token on each request and enforces the
// approved-email allowlist. If Supabase auth isn't configured (e.g. local
// dev without keys), the gate is disabled so the app still runs.
async function requireAuth(req, res, next) {
  if (!supabase) return next();

  const header = req.header('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'נדרשת התחברות' });
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'התחברות לא תקינה' });
    }

    const email = (data.user.email || '').toLowerCase();
    const allowed = allowedEmails();
    // If no allowlist is configured, allow any authenticated user (so the
    // app is usable before the list is set); once set, enforce it.
    if (allowed.length > 0 && !allowed.includes(email)) {
      return res.status(403).json({ error: 'אין לך הרשאה לגשת למערכת' });
    }

    req.user = data.user;
    next();
  } catch (err) {
    res.status(401).json({ error: 'התחברות לא תקינה' });
  }
}

module.exports = requireAuth;
