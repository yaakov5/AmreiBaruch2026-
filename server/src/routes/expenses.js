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
    include: { category: true },
    orderBy: { gregorianDate: 'desc' },
  });
  res.json(records);
});

router.post('/', upload.single('invoice'), async (req, res) => {
  const { categoryId, description, amount, gregorianDate, parashaOverride, paymentMethod } = req.body;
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
        paymentMethod: paymentMethod || null,
        invoiceImagePath,
      },
      include: { category: true },
    });
    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ error: err.message || 'שגיאת שרת' });
  }
});

router.put('/:id', upload.single('invoice'), async (req, res) => {
  const id = Number(req.params.id);
  const { categoryId, description, amount, gregorianDate, parashaOverride, removeInvoice, paymentMethod } = req.body;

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
        paymentMethod: paymentMethod !== undefined ? paymentMethod || null : undefined,
        invoiceImagePath,
      },
      include: { category: true },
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

module.exports = router;
