const express = require('express');
const { getHebrewDateInfo, shabbatOfWeek } = require('../hebcal');

const router = express.Router();

router.get('/info', (req, res) => {
  const date = req.query.date ? new Date(req.query.date) : new Date();
  const { hebrewDate, parasha } = getHebrewDateInfo(date);
  const sat = shabbatOfWeek(date);
  res.json({ hebrewDate, parasha, shabbatDate: sat.toISOString() });
});

// Recent Shabbatot with their parasha, for the "pick a week" dropdown.
// Returns this week plus the previous `count` weeks (newest first).
router.get('/weeks', (req, res) => {
  const count = Math.min(Number(req.query.count) || 12, 60);
  const thisSat = shabbatOfWeek(new Date());
  const weeks = [];
  for (let i = 0; i < count; i++) {
    const sat = new Date(thisSat);
    sat.setDate(sat.getDate() - i * 7);
    const { hebrewDate, parasha } = getHebrewDateInfo(sat);
    weeks.push({ shabbatDate: sat.toISOString(), hebrewDate, parasha });
  }
  res.json(weeks);
});

module.exports = router;
