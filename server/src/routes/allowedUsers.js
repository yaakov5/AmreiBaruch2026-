const express = require('express');
const prisma = require('../db');
const { requireAdmin, invalidateAllowlistCache } = require('../middleware/auth');
const { createOrUpdateAuthUser } = require('../supabaseAdmin');

const router = express.Router();

// All routes here require admin (enforced per-route below).

router.get('/', requireAdmin, async (req, res) => {
  const users = await prisma.allowedUser.findMany({ orderBy: { createdAt: 'asc' } });
  res.json(users);
});

router.post('/', requireAdmin, async (req, res) => {
  const { email, name, password } = req.body;
  const clean = (email || '').trim().toLowerCase();
  if (!clean || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) {
    return res.status(400).json({ error: 'כתובת אימייל אינה תקינה' });
  }
  if (password && password.length < 6) {
    return res.status(400).json({ error: 'הסיסמה חייבת להכיל לפחות 6 תווים' });
  }

  // If a password was provided, create/confirm the login account first.
  if (password) {
    const result = await createOrUpdateAuthUser(clean, password);
    if (result.error) {
      return res.status(500).json({ error: `יצירת המשתמש נכשלה: ${result.error}` });
    }
  }

  try {
    const user = await prisma.allowedUser.upsert({
      where: { email: clean },
      update: { name: name?.trim() || null },
      create: { email: clean, name: name?.trim() || null },
    });
    invalidateAllowlistCache();
    res.status(201).json(user);
  } catch (err) {
    throw err;
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  await prisma.allowedUser.delete({ where: { id } });
  invalidateAllowlistCache();
  res.status(204).end();
});

module.exports = router;
