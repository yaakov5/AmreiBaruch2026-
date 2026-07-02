const express = require('express');
const prisma = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes here require admin (enforced per-route below).

router.get('/', requireAdmin, async (req, res) => {
  const users = await prisma.allowedUser.findMany({ orderBy: { createdAt: 'asc' } });
  res.json(users);
});

router.post('/', requireAdmin, async (req, res) => {
  const { email, name } = req.body;
  const clean = (email || '').trim().toLowerCase();
  if (!clean || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) {
    return res.status(400).json({ error: 'כתובת אימייל אינה תקינה' });
  }
  try {
    const user = await prisma.allowedUser.create({
      data: { email: clean, name: name?.trim() || null },
    });
    res.status(201).json(user);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'האימייל כבר קיים ברשימה' });
    }
    throw err;
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  await prisma.allowedUser.delete({ where: { id } });
  res.status(204).end();
});

module.exports = router;
