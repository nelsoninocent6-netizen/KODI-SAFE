/**
 * KodiSafe — api/server.js
 * ─────────────────────────────────────────────────────────────
 * Backend entry point. Serves the frontend and handles M-Pesa API.
 *
 * START:
 *   npm install
 *   node api/server.js
 *
 * PRODUCTION:
 *   npm install pm2 -g
 *   pm2 start api/server.js --name kodisafe
 * ─────────────────────────────────────────────────────────────
 */

require('dotenv').config();

const express    = require('express');
const path       = require('path');
const mpesaRoutes = require('./mpesa');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve frontend static files ────────────────────────────────
app.use(express.static(path.join(__dirname, '..')));

// ── API Routes ────────────────────────────────────────────────
app.use('/api/mpesa', mpesaRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'KodiSafe API', time: new Date() });
});

// ── Start server ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🏠 KodiSafe API running on http://localhost:${PORT}`);
  console.log(`📱 M-Pesa mode: ${process.env.MPESA_ENV || 'not configured'}`);
  console.log(`🌐 Open http://localhost:${PORT} to view the app\n`);
});
