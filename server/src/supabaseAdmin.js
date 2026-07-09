const { createClient } = require('@supabase/supabase-js');

// Admin client (service role) for creating/confirming user accounts.
const supabaseAdmin =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
    : null;

// Creates a confirmed auth account, or updates the password if it already
// exists. Returns { ok } or { error }.
async function createOrUpdateAuthUser(email, password) {
  if (!supabaseAdmin) return { error: 'Supabase admin not configured' };

  const { error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (!error) return { ok: true };

  // Already exists → find and update the password.
  const msg = (error.message || '').toLowerCase();
  if (msg.includes('already') || msg.includes('registered') || error.status === 422) {
    const { data } = await supabaseAdmin.auth.admin.listUsers();
    const existing = data?.users?.find((u) => (u.email || '').toLowerCase() === email);
    if (existing) {
      const { error: upErr } = await supabaseAdmin.auth.admin.updateUserById(existing.id, {
        password,
        email_confirm: true,
      });
      if (upErr) return { error: upErr.message };
      return { ok: true };
    }
  }
  return { error: error.message };
}

module.exports = { supabaseAdmin, createOrUpdateAuthUser };
