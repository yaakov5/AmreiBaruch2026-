const express = require('express');
const prisma = require('../db');
const { shabbatOfWeek } = require('../hebcal');

const router = express.Router();

function weekRange(dateStr) {
  const sat = shabbatOfWeek(new Date(dateStr));
  const start = new Date(sat);
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  const end = new Date(sat);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

const includeFull = {
  category: true,
  person: true,
  payments: { orderBy: { date: 'asc' } },
};

router.get('/', async (req, res) => {
  const { weekOf, personId, from, to } = req.query;
  const where = {};

  if (weekOf) {
    const { start, end } = weekRange(weekOf);
    where.gregorianDate = { gte: start, lte: end };
  } else if (from || to) {
    where.gregorianDate = {};
    if (from) where.gregorianDate.gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      where.gregorianDate.lte = end;
    }
  }

  if (personId) {
    where.personId = Number(personId);
  }

  const records = await prisma.incomeRecord.findMany({
    where,
    include: includeFull,
    orderBy: { gregorianDate: 'desc' },
  });
  res.json(records);
});

router.post('/', async (req, res) => {
  const {
    categoryId,
    isOneTime,
    oneTimeLabel,
    personId,
    gregorianDate,
    parashaOverride,
    pledgedAmount,
  } = req.body;

  if (!gregorianDate) {
    return res.status(400).json({ error: 'תאריך הוא שדה חובה' });
  }
  if (!isOneTime && !categoryId) {
    return res.status(400).json({ error: 'יש לבחור קטגוריה או לסמן כהכנסה חד פעמית' });
  }
  if (isOneTime && (!oneTimeLabel || !oneTimeLabel.trim())) {
    return res.status(400).json({ error: 'יש להזין תיאור להכנסה חד פעמית' });
  }
  if (pledgedAmount === undefined || pledgedAmount === null || Number.isNaN(Number(pledgedAmount))) {
    return res.status(400).json({ error: 'סכום התחייבות אינו תקין' });
  }

  const record = await prisma.incomeRecord.create({
    data: {
      categoryId: isOneTime ? null : Number(categoryId),
      isOneTime: !!isOneTime,
      oneTimeLabel: isOneTime ? oneTimeLabel.trim() : null,
      personId: personId ? Number(personId) : null,
      gregorianDate: new Date(gregorianDate),
      parashaOverride: parashaOverride?.trim() || null,
      pledgedAmount: Number(pledgedAmount),
    },
    include: includeFull,
  });
  res.status(201).json(record);
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const {
    categoryId,
    isOneTime,
    oneTimeLabel,
    personId,
    gregorianDate,
    parashaOverride,
    pledgedAmount,
  } = req.body;

  const record = await prisma.incomeRecord.update({
    where: { id },
    data: {
      categoryId: isOneTime ? null : categoryId ? Number(categoryId) : null,
      isOneTime: !!isOneTime,
      oneTimeLabel: isOneTime ? oneTimeLabel?.trim() || null : null,
      personId: personId ? Number(personId) : null,
      gregorianDate: gregorianDate ? new Date(gregorianDate) : undefined,
      parashaOverride: parashaOverride?.trim() || null,
      pledgedAmount: pledgedAmount !== undefined ? Number(pledgedAmount) : undefined,
    },
    include: includeFull,
  });
  res.json(record);
});

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  await prisma.incomeRecord.delete({ where: { id } });
  res.status(204).end();
});

router.post('/:id/payments', async (req, res) => {
  const incomeRecordId = Number(req.params.id);
  const { amount, date, method } = req.body;
  if (amount === undefined || Number.isNaN(Number(amount))) {
    return res.status(400).json({ error: 'סכום תשלום אינו תקין' });
  }
  await prisma.payment.create({
    data: {
      incomeRecordId,
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      method: method || null,
    },
  });
  const record = await prisma.incomeRecord.findUnique({
    where: { id: incomeRecordId },
    include: includeFull,
  });
  res.status(201).json(record);
});

router.put('/payments/:paymentId', async (req, res) => {
  const paymentId = Number(req.params.paymentId);
  const { amount, date, method } = req.body;
  const payment = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      amount: amount !== undefined ? Number(amount) : undefined,
      date: date ? new Date(date) : undefined,
      method: method !== undefined ? method || null : undefined,
    },
  });
  const record = await prisma.incomeRecord.findUnique({
    where: { id: payment.incomeRecordId },
    include: includeFull,
  });
  res.json(record);
});

router.delete('/payments/:paymentId', async (req, res) => {
  const paymentId = Number(req.params.paymentId);
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) return res.status(404).end();
  await prisma.payment.delete({ where: { id: paymentId } });
  const record = await prisma.incomeRecord.findUnique({
    where: { id: payment.incomeRecordId },
    include: includeFull,
  });
  res.json(record);
});

module.exports = router;
