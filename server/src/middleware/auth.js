const { createClient } = require('@supabase/supabase-js');
const prisma = require('../db');
const { ALL_TABS } = require('../tabs');

// Supabase client used only to validate a user's access token.
const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY)
    : null;

// In-memory caches (persist across requests on a warm serverless instance).
const TOKEN_TTL_MS = 5 * 60 * 1000;
const USERS_TTL_MS = 60 * 1000;
const tokenCache = new Map(); // token -> { email, expires }
let usersCache = { map: null, expires: 0 }; // email -> tabs[]

function adminEmails() {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

async function allowedUsersMap() {
  const now = Date.now();
  if (usersCache.map && usersCache.expires > now) return usersCache.map;
  const rows = await prisma.allowedUser.findMany({ select: { email: true, tabs: true } });
  const map = new Map(rows.map((r) => [r.email.toLowerCase(), r.tabs || []]));
  usersCache = { map, expires: now + USERS_TTL_MS };
  return map;
}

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

async function requireAuth(req, res, next) {
  if (!supabase) {
    req.isAdmin = true;
    req.tabs = ALL_TABS;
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

    const isAdmin = adminEmails().includes(email);
    const users = await allowedUsersMap();
    if (!isAdmin && !users.has(email)) {
      return res.status(403).json({ error: 'אין לך הרשאה לגשת למערכת' });
    }

    const stored = users.get(email) || [];
    req.userEmail = email;
    req.isAdmin = isAdmin;
    // Admin sees all; a user with no configured tabs also sees all.
    req.tabs = isAdmin || stored.length === 0 ? ALL_TABS : stored;
    next();
  } catch (err) {
    res.status(401).json({ error: 'התחברות לא תקינה' });
  }
}

function requireAdmin(req, res, next) {
  if (req.isAdmin) return next();
  res.status(403).json({ error: 'נדרשת הרשאת מנהל' });
}

function invalidateAllowlistCache() {
  usersCache = { map: null, expires: 0 };
}

module.exports = requireAuth;
module.exports.requireAdmin = requireAdmin;
module.exports.invalidateAllowlistCache = invalidateAllowlistCache;
