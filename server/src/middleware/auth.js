const { createClient } = require('@supabase/supabase-js');
const prisma = require('../db');

// Supabase client used only to validate a user's access token.
const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY)
    : null;

// Bootstrap admins (comma-separated env). Admins can always log in and are
// the only ones allowed to manage the approved-users list.
function adminEmails() {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

async function isEmailAllowed(email) {
  if (adminEmails().includes(email)) return true;
  const found = await prisma.allowedUser.findUnique({ where: { email } });
  return !!found;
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
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'התחברות לא תקינה' });
    }

    const email = (data.user.email || '').toLowerCase();
    if (!(await isEmailAllowed(email))) {
      return res.status(403).json({ error: 'אין לך הרשאה לגשת למערכת' });
    }

    req.user = data.user;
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

module.exports = requireAuth;
module.exports.requireAdmin = requireAdmin;
