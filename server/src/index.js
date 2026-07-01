// Local development entry point. In production (Vercel), api/[...path].js
// imports app.js directly as a serverless function instead of listening.
const app = require('./app');

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
