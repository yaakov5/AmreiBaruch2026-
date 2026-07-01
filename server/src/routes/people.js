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
