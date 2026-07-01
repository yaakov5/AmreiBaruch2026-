const express = require('express');
const { getHebrewDateInfo, shabbatOfWeek } = require('../hebcal');

const router = express.Router();

router.get('/info', (req, res) => {
  const date = req.query.date ? new Date(req.query.date) : new Date();
  const { hebrewDate, parasha } = getHebrewDateInfo(date);
  const sat = shabbatOfWeek(date);
  res.json({ hebrewDate, parasha, shabbatDate: sat.toISOString() });
});

module.exports = router;
