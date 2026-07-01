// Simple shared-password gate. If APP_PASSWORD is not set, the gate is
// disabled (useful for local development). In production, set APP_PASSWORD
// so the whole API requires the `x-app-password` header to match.
function requireAppPassword(req, res, next) {
  const configured = process.env.APP_PASSWORD;
  if (!configured) return next();

  const provided = req.header('x-app-password');
  if (provided === configured) return next();

  res.status(401).json({ error: 'סיסמה שגויה' });
}

module.exports = requireAppPassword;
