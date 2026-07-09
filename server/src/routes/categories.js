const express = require('express');
const prisma = require('../db');

const router = express.Router();

const VALID_TYPES = ['INCOME_ONLY', 'EXPENSE_ONLY', 'BOTH'];

function parseRecurrence(recurrence, weekDate) {
  const rec = recurrence === 'ONE_TIME' ? 'ONE_TIME' : 'FIXED';
  return {
    recurrence: rec,
    weekDate: rec === 'ONE_TIME' && weekDate ? new Date(weekDate) : null,
  };
}

router.get('/', async (req, res) => {
  const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
  res.json(categories);
});

router.post('/', async (req, res) => {
  const { name, type, recurrence, weekDate } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'שם קטגוריה הוא שדה חובה' });
  }
  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ error: 'סוג קטגוריה לא תקין' });
  }
  const rec = parseRecurrence(recurrence, weekDate);
  if (rec.recurrence === 'ONE_TIME' && !rec.weekDate) {
    return res.status(400).json({ error: 'יש לבחור שבת/פרשה לקטגוריה חד פעמית' });
  }
  try {
    const category = await prisma.category.create({ data: { name: name.trim(), type, ...rec } });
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
  const { name, type, recurrence, weekDate } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'שם קטגוריה הוא שדה חובה' });
  }
  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ error: 'סוג קטגוריה לא תקין' });
  }
  const rec = parseRecurrence(recurrence, weekDate);
  if (rec.recurrence === 'ONE_TIME' && !rec.weekDate) {
    return res.status(400).json({ error: 'יש לבחור שבת/פרשה לקטגוריה חד פעמית' });
  }
  try {
    const category = await prisma.category.update({
      where: { id },
      data: { name: name.trim(), type, ...rec },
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
