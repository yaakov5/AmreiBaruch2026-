const express = require('express');
const prisma = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  const people = await prisma.person.findMany({ orderBy: { fullName: 'asc' } });
  res.json(people);
});

router.post('/', async (req, res) => {
  const { fullName, phone } = req.body;
  if (!fullName || !fullName.trim()) {
    return res.status(400).json({ error: 'שם מלא הוא שדה חובה' });
  }
  const person = await prisma.person.create({
    data: { fullName: fullName.trim(), phone: phone?.trim() || null },
  });
  res.status(201).json(person);
});

// Bulk import from an Excel file (parsed on the client into rows).
router.post('/bulk', async (req, res) => {
  const incoming = Array.isArray(req.body?.people) ? req.body.people : [];
  const existing = await prisma.person.findMany({ select: { fullName: true } });
  const seen = new Set(existing.map((p) => p.fullName.trim().toLowerCase()));

  const toCreate = [];
  let skipped = 0;
  for (const row of incoming) {
    const fullName = (row?.fullName || '').toString().trim();
    if (!fullName) {
      skipped++;
      continue;
    }
    const key = fullName.toLowerCase();
    if (seen.has(key)) {
      skipped++;
      continue;
    }
    seen.add(key);
    toCreate.push({ fullName, phone: (row?.phone || '').toString().trim() || null });
  }

  if (toCreate.length) {
    await prisma.person.createMany({ data: toCreate });
  }
  res.json({ created: toCreate.length, skipped });
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { fullName, phone } = req.body;
  if (!fullName || !fullName.trim()) {
    return res.status(400).json({ error: 'שם מלא הוא שדה חובה' });
  }
  const person = await prisma.person.update({
    where: { id },
    data: { fullName: fullName.trim(), phone: phone?.trim() || null },
  });
  res.json(person);
});

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  await prisma.person.delete({ where: { id } });
  res.status(204).end();
});

module.exports = router;
