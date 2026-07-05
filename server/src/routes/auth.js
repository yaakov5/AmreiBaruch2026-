const express = require('express');

const router = express.Router();

// Reached only after requireAuth validated the user and allowlist. Tells the
// frontend who they are and whether they can manage the users list.
router.get('/check', (req, res) => {
  res.json({
    ok: true,
    email: req.userEmail || null,
    isAdmin: !!req.isAdmin,
    tabs: req.tabs || [],
  });
});

module.exports = router;
