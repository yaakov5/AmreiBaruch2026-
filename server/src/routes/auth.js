const express = require('express');

const router = express.Router();

// If we reach this handler, the requireAppPassword middleware (mounted
// before all /api routes) already validated the password, or the gate is
// disabled. Used by the frontend both to log in and to re-validate a
// stored password on load.
router.get('/check', (req, res) => {
  res.json({ ok: true });
});

module.exports = router;
