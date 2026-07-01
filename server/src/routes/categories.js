const express = require('express');
const prisma = require('../db');

const router = express.Router();

const VALID_TYPES = ['INCOME_ONLY', 'EXPENSE_ONLY', 'BOTH'];

router.get('/', async (req, res) => {
  const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
  res.json(categories);
});

router.post('/', async (req, res) => {
  const { name, type } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'שם קטגוריה הוא שדה חובה' });
  }
  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ error: 'סוג קטגוריה לא תקין' });
  }
  try {
    const category = await prisma.category.create({ data: { name: name.trim(), type } });
    res.status(201).json(category);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'קטגוריה בשם זה כבר קיימת' });
    }
    throw err;
  }
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, type } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'שם קטגוריה הוא שדה חובה' });
  }
  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ error: 'סוג קטגוריה לא תקין' });
  }
  try {
    const category = await prisma.category.update({
      where: { id },
      data: { name: name.trim(), type },
    });
    res.json(category);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'קטגוריה בשם זה כבר קיימת' });
    }
    throw err;
  }
});

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  await prisma.category.delete({ where: { id } });
  res.status(204).end();
});

module.exports = router;
