const express = require('express');
const prisma = require('../db');
const { requireAdmin, invalidateAllowlistCache } = require('../middleware/auth');
const { createOrUpdateAuthUser } = require('../supabaseAdmin');
const { ALL_TABS } = require('../tabs');

const router = express.Router();

function cleanTabs(tabs) {
  if (!Array.isArray(tabs)) return [];
  return tabs.filter((t) => ALL_TABS.includes(t));
}

router.get('/', requireAdmin, async (req, res) => {
  const users = await prisma.allowedUser.findMany({ orderBy: { createdAt: 'asc' } });
  res.json(users);
});

router.post('/', requireAdmin, async (req, res) => {
  const { email, name, password, tabs } = req.body;
  const clean = (email || '').trim().toLowerCase();
  if (!clean || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) {
    return res.status(400).json({ error: 'כתובת אימייל אינה תקינה' });
  }
  if (password && password.length < 6) {
    return res.status(400).json({ error: 'הסיסמה חייבת להכיל לפחות 6 תווים' });
  }

  if (password) {
    const result = await createOrUpdateAuthUser(clean, password);
    if (result.error) {
      return res.status(500).json({ error: `יצירת המשתמש נכשלה: ${result.error}` });
    }
  }

  // Default a new user to all tabs unless a specific set was chosen.
  const tabList = tabs === undefined ? ALL_TABS : cleanTabs(tabs);

  const user = await prisma.allowedUser.upsert({
    where: { email: clean },
    update: { name: name?.trim() || null, tabs: tabList },
    create: { email: clean, name: name?.trim() || null, tabs: tabList },
  });
  invalidateAllowlistCache();
  res.status(201).json(user);
});

router.put('/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { name, tabs } = req.body;
  const data = {};
  if (name !== undefined) data.name = name?.trim() || null;
  if (tabs !== undefined) data.tabs = cleanTabs(tabs);
  const user = await prisma.allowedUser.update({ where: { id }, data });
  invalidateAllowlistCache();
  res.json(user);
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  await prisma.allowedUser.delete({ where: { id } });
  invalidateAllowlistCache();
  res.status(204).end();
});

module.exports = router;
