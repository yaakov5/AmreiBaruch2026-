const express = require('express');
const multer = require('multer');
const prisma = require('../db');
const { saveInvoice, deleteInvoice } = require('../storage');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype) || file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('ניתן להעלות רק תמונה או PDF'));
    }
  },
});

const includeFull = {
  category: true,
  payments: { orderBy: { date: 'asc' } },
};

function weekRange(dateStr) {
  const { shabbatOfWeek } = require('../hebcal');
  const sat = shabbatOfWeek(new Date(dateStr));
  const start = new Date(sat);
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  const end = new Date(sat);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

router.get('/', async (req, res) => {
  const { weekOf, from, to } = req.query;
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

  const records = await prisma.expenseRecord.findMany({
    where,
    include: includeFull,
    orderBy: { gregorianDate: 'desc' },
  });
  res.json(records);
});

router.post('/', upload.single('invoice'), async (req, res) => {
  const {
    categoryId,
    description,
    amount,
    gregorianDate,
    parashaOverride,
    firstPayment,
    firstPaymentMethod,
  } = req.body;
  if (!description || !description.trim()) {
    return res.status(400).json({ error: 'תיאור הוא שדה חובה' });
  }
  if (!gregorianDate) {
    return res.status(400).json({ error: 'תאריך הוא שדה חובה' });
  }
  if (amount === undefined || Number.isNaN(Number(amount))) {
    return res.status(400).json({ error: 'סכום אינו תקין' });
  }

  try {
    const invoiceImagePath = await saveInvoice(req.file);
    const record = await prisma.expenseRecord.create({
      data: {
        categoryId: categoryId ? Number(categoryId) : null,
        description: description.trim(),
        amount: Number(amount),
        gregorianDate: new Date(gregorianDate),
        parashaOverride: parashaOverride?.trim() || null,
        invoiceImagePath,
      },
    });

    if (firstPayment && !Number.isNaN(Number(firstPayment)) && Number(firstPayment) > 0) {
      await prisma.expensePayment.create({
        data: {
          expenseRecordId: record.id,
          amount: Number(firstPayment),
          date: new Date(gregorianDate),
          method: firstPaymentMethod || null,
        },
      });
    }

    const full = await prisma.expenseRecord.findUnique({ where: { id: record.id }, include: includeFull });
    res.status(201).json(full);
  } catch (err) {
    res.status(500).json({ error: err.message || 'שגיאת שרת' });
  }
});

router.put('/:id', upload.single('invoice'), async (req, res) => {
  const id = Number(req.params.id);
  const { categoryId, description, amount, gregorianDate, parashaOverride, removeInvoice } = req.body;

  const existing = await prisma.expenseRecord.findUnique({ where: { id } });
  if (!existing) return res.status(404).end();

  try {
    let invoiceImagePath = existing.invoiceImagePath;
    if (req.file) {
      await deleteInvoice(existing.invoiceImagePath);
      invoiceImagePath = await saveInvoice(req.file);
    } else if (removeInvoice === 'true') {
      await deleteInvoice(existing.invoiceImagePath);
      invoiceImagePath = null;
    }

    const record = await prisma.expenseRecord.update({
      where: { id },
      data: {
        categoryId: categoryId ? Number(categoryId) : null,
        description: description?.trim(),
        amount: amount !== undefined ? Number(amount) : undefined,
        gregorianDate: gregorianDate ? new Date(gregorianDate) : undefined,
        parashaOverride: parashaOverride?.trim() || null,
        invoiceImagePath,
      },
      include: includeFull,
    });
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message || 'שגיאת שרת' });
  }
});

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.expenseRecord.findUnique({ where: { id } });
  if (existing?.invoiceImagePath) {
    await deleteInvoice(existing.invoiceImagePath);
  }
  await prisma.expenseRecord.delete({ where: { id } });
  res.status(204).end();
});

// Payments (transactions) against an expense.
router.post('/:id/payments', async (req, res) => {
  const expenseRecordId = Number(req.params.id);
  const { amount, date, method } = req.body;
  if (amount === undefined || Number.isNaN(Number(amount))) {
    return res.status(400).json({ error: 'סכום תשלום אינו תקין' });
  }
  await prisma.expensePayment.create({
    data: {
      expenseRecordId,
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      method: method || null,
    },
  });
  const record = await prisma.expenseRecord.findUnique({ where: { id: expenseRecordId }, include: includeFull });
  res.status(201).json(record);
});

router.delete('/payments/:paymentId', async (req, res) => {
  const paymentId = Number(req.params.paymentId);
  const payment = await prisma.expensePayment.findUnique({ where: { id: paymentId } });
  if (!payment) return res.status(404).end();
  await prisma.expensePayment.delete({ where: { id: paymentId } });
  const record = await prisma.expenseRecord.findUnique({
    where: { id: payment.expenseRecordId },
    include: includeFull,
  });
  res.json(record);
});

module.exports = router;
