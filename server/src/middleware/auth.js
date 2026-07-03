const { createClient } = require('@supabase/supabase-js');
const prisma = require('../db');

// Supabase client used only to validate a user's access token.
const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY)
    : null;

// In-memory caches (persist across requests on a warm serverless instance).
// Avoids hitting Supabase Auth + the DB on every single API call.
const TOKEN_TTL_MS = 5 * 60 * 1000;
const ALLOWLIST_TTL_MS = 60 * 1000;
const tokenCache = new Map(); // token -> { email, expires }
let allowlistCache = { emails: null, expires: 0 };

// Bootstrap admins (comma-separated env). Admins can always log in and are
// the only ones allowed to manage the approved-users list.
function adminEmails() {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

async function allowlistEmails() {
  const now = Date.now();
  if (allowlistCache.emails && allowlistCache.expires > now) {
    return allowlistCache.emails;
  }
  const rows = await prisma.allowedUser.findMany({ select: { email: true } });
  const emails = new Set(rows.map((r) => r.email.toLowerCase()));
  allowlistCache = { emails, expires: now + ALLOWLIST_TTL_MS };
  return emails;
}

async function isEmailAllowed(email) {
  if (adminEmails().includes(email)) return true;
  const emails = await allowlistEmails();
  return emails.has(email);
}

// Resolve the email for a token, using a short-lived cache to skip repeated
// network calls to Supabase Auth for the same token.
async function emailForToken(token) {
  const now = Date.now();
  const cached = tokenCache.get(token);
  if (cached && cached.expires > now) return cached.email;

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  const email = (data.user.email || '').toLowerCase();
  tokenCache.set(token, { email, expires: now + TOKEN_TTL_MS });
  return email;
}

// Verifies the Supabase bearer token and enforces the allowlist (admins in
// ADMIN_EMAILS, plus anyone in the AllowedUser table). If Supabase auth
// isn't configured (local dev without keys), the gate is disabled.
async function requireAuth(req, res, next) {
  if (!supabase) {
    req.isAdmin = true;
    return next();
  }

  const header = req.header('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'נדרשת התחברות' });
  }

  try {
    const email = await emailForToken(token);
    if (!email) {
      return res.status(401).json({ error: 'התחברות לא תקינה' });
    }
    if (!(await isEmailAllowed(email))) {
      return res.status(403).json({ error: 'אין לך הרשאה לגשת למערכת' });
    }

    req.userEmail = email;
    req.isAdmin = adminEmails().includes(email);
    next();
  } catch (err) {
    res.status(401).json({ error: 'התחברות לא תקינה' });
  }
}

function requireAdmin(req, res, next) {
  if (req.isAdmin) return next();
  res.status(403).json({ error: 'נדרשת הרשאת מנהל' });
}

// Called after the admin list changes so the next request sees it immediately.
function invalidateAllowlistCache() {
  allowlistCache = { emails: null, expires: 0 };
}

module.exports = requireAuth;
module.exports.requireAdmin = requireAdmin;
module.exports.invalidateAllowlistCache = invalidateAllowlistCache;
