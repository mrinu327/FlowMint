import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { apiRouter } from './api.js';
import { initSchema, closeDb, db } from './db.js';
import { seedDatabase } from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';

// In production, frontend and backend share the same origin, minimizing CORS exposure.
// In development or if CORS_ORIGIN is specified, enable appropriate CORS headers.
if (!isProduction || process.env.CORS_ORIGIN) {
  app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN } : undefined));
}

app.use(express.json());

// Initialize SQLite Schema
initSchema();

// Auto-seed initial benchmark master data ONLY if the database is brand new (0 users)
try {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount === 0) {
    console.log('[BOOTSTRAP] Empty database detected. Seeding baseline benchmark master data & initial accounts...');
    seedDatabase();
  }
} catch (err) {
  console.warn('[BOOTSTRAP] Error verifying database seed state:', err.message);
}

// Mount API Router
app.use('/api', apiRouter);

// Serve static frontend in production if built
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(distPath, 'index.html'));
    }
  });
}

// Bind to 0.0.0.0 for seamless container networking on Railway and Docker
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[SERVER] FlowMint ERP running on port ${PORT} (env: ${process.env.NODE_ENV || 'development'})`);
});

// Graceful process shutdown
function gracefulShutdown(signal) {
  console.log(`[SERVER] Received ${signal}. Starting graceful shutdown...`);
  server.close(() => {
    console.log('[SERVER] HTTP server closed.');
    closeDb();
    process.exit(0);
  });

  setTimeout(() => {
    console.error('[SERVER] Forced shutdown after timeout.');
    closeDb();
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
