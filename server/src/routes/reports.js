const express = require('express');
const prisma = require('../db');
const { shabbatOfWeek, getHebrewDateInfo } = require('../hebcal');

const router = express.Router();

function weekRange(dateStr) {
  const sat = shabbatOfWeek(new Date(dateStr));
  const start = new Date(sat);
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  const end = new Date(sat);
  end.setHours(23, 59, 59, 999);
  return { start, end, sat };
}

function sumPayments(record) {
  return record.payments.reduce((s, p) => s + p.amount, 0);
}

// GET /api/reports/person/:personId?from=&to=
router.get('/person/:personId', async (req, res) => {
  const personId = Number(req.params.personId);
  const { from, to } = req.query;

  const person = await prisma.person.findUnique({ where: { id: personId } });
  if (!person) return res.status(404).json({ error: 'אדם לא נמצא' });

  const where = { personId };
  if (from || to) {
    where.gregorianDate = {};
    if (from) where.gregorianDate.gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      where.gregorianDate.lte = end;
    }
  }

  const records = await prisma.incomeRecord.findMany({
    where,
    include: { category: true, payments: true },
    orderBy: { gregorianDate: 'desc' },
  });

  const rows = records.map((r) => {
    const paid = sumPayments(r);
    return {
      id: r.id,
      categoryName: r.isOneTime ? r.oneTimeLabel : r.category?.name || '—',
      date: r.gregorianDate,
      pledged: r.pledgedAmount,
      paid,
      balance: r.pledgedAmount - paid,
    };
  });

  const totals = rows.reduce(
    (acc, r) => ({
      pledged: acc.pledged + r.pledged,
      paid: acc.paid + r.paid,
      balance: acc.balance + r.balance,
    }),
    { pledged: 0, paid: 0, balance: 0 }
  );

  res.json({ person, rows, totals });
});

// GET /api/reports/weekly?weekOf=YYYY-MM-DD  OR  ?from=&to=
router.get('/weekly', async (req, res) => {
  const { weekOf, from, to } = req.query;

  let incomeDateFilter;
  let expenseDateFilter;
  let meta = {};

  if (from || to) {
    const filter = {};
    if (from) filter.gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.lte = end;
    }
    incomeDateFilter = filter;
    expenseDateFilter = filter;
    meta = { mode: 'range', from, to };
  } else {
    const base = weekOf || new Date().toISOString();
    const { start, end, sat } = weekRange(base);
    incomeDateFilter = { gte: start, lte: end };
    expenseDateFilter = { gte: start, lte: end };
    const { hebrewDate, parasha } = getHebrewDateInfo(sat);
    meta = {
      mode: 'week',
      shabbatDate: sat.toISOString(),
      hebrewDate,
      parasha,
    };
  }

  const [incomeRecords, expenseRecords] = await Promise.all([
    prisma.incomeRecord.findMany({
      where: { gregorianDate: incomeDateFilter },
      include: { category: true, person: true, payments: true },
      orderBy: { gregorianDate: 'asc' },
    }),
    prisma.expenseRecord.findMany({
      where: { gregorianDate: expenseDateFilter },
      include: { category: true, payments: true },
      orderBy: { gregorianDate: 'asc' },
    }),
  ]);

  const incomeTable = incomeRecords.map((r) => ({
    id: r.id,
    categoryName: r.isOneTime ? `${r.oneTimeLabel} (חד פעמי)` : r.category?.name || '—',
    personName: r.person?.fullName || '—',
    pledged: r.pledgedAmount,
    paid: sumPayments(r),
    date: r.gregorianDate,
  }));

  const expenseTable = expenseRecords.map((r) => ({
    id: r.id,
    categoryName: r.category?.name || '—',
    description: r.description,
    amount: r.amount,
    paid: sumPayments(r),
    date: r.gregorianDate,
  }));

  const totalPledged = incomeTable.reduce((s, r) => s + r.pledged, 0);
  const totalReceived = incomeTable.reduce((s, r) => s + r.paid, 0);
  const totalBills = expenseTable.reduce((s, r) => s + r.amount, 0);
  const totalPaid = expenseTable.reduce((s, r) => s + r.paid, 0);

  res.json({
    meta,
    incomeTable,
    expenseTable,
    totals: {
      pledged: totalPledged, // income committed (sales)
      income: totalReceived, // income actually received (transactions)
      bills: totalBills, // expense committed (sales)
      expense: totalPaid, // expense actually paid (transactions)
      net: totalReceived - totalPaid,
    },
  });
});

// GET /api/reports/checklist?weekOf=YYYY-MM-DD
router.get('/checklist', async (req, res) => {
  const base = req.query.weekOf || new Date().toISOString();
  const { start, end, sat } = weekRange(base);
  const { hebrewDate, parasha } = getHebrewDateInfo(sat);

  const [categories, incomeRecords] = await Promise.all([
    prisma.category.findMany({
      where: {
        type: { in: ['INCOME_ONLY', 'BOTH'] },
        // Fixed categories every week; one-time categories only in their week.
        OR: [
          { recurrence: 'FIXED' },
          { recurrence: 'ONE_TIME', weekDate: { gte: start, lte: end } },
        ],
      },
      orderBy: { name: 'asc' },
    }),
    prisma.incomeRecord.findMany({
      where: { gregorianDate: { gte: start, lte: end } },
      include: { person: true },
    }),
  ]);

  const rows = [];

  for (const cat of categories) {
    const matches = incomeRecords.filter((r) => !r.isOneTime && r.categoryId === cat.id);
    const contributors = matches.filter((r) => r.personId).map((r) => r.person.fullName);
    rows.push({
      label: cat.name,
      isOneTime: cat.recurrence === 'ONE_TIME',
      hasContributor: contributors.length > 0,
      contributors,
    });
  }

  const oneTimeRecords = incomeRecords.filter((r) => r.isOneTime);
  for (const r of oneTimeRecords) {
    rows.push({
      label: r.oneTimeLabel,
      isOneTime: true,
      hasContributor: !!r.personId,
      contributors: r.personId ? [r.person.fullName] : [],
    });
  }

  res.json({
    shabbatDate: sat.toISOString(),
    hebrewDate,
    parasha,
    rows,
  });
});

module.exports = router;
