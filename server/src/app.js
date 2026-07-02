require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const path = require('path');

const requireAuth = require('./middleware/auth');
const authRouter = require('./routes/auth');
const allowedUsersRouter = require('./routes/allowedUsers');
const peopleRouter = require('./routes/people');
const categoriesRouter = require('./routes/categories');
const incomeRouter = require('./routes/income');
const expensesRouter = require('./routes/expenses');
const reportsRouter = require('./routes/reports');
const hebcalRouter = require('./routes/hebcal');

const app = express();

app.use(cors());
app.use(express.json());
// Local-dev fallback only: in production, invoice images live in Supabase
// Storage and invoiceImagePath is a full public URL.
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api', requireAuth);

app.use('/api/auth', authRouter);
app.use('/api/allowed-users', allowedUsersRouter);
app.use('/api/people', peopleRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/income', incomeRouter);
app.use('/api/expenses', expensesRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/hebcal', hebcalRouter);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'שגיאת שרת' });
});

module.exports = app;
