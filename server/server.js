import 'dotenv/config';
import { connectDatabase } from './config/database.js';
import { seedInitialData } from './utils/seedData.js';
import { createApiApp } from './app.js';

async function startStandaloneServer() {
  await connectDatabase();
  await seedInitialData();

  const app = createApiApp();
  app.get('/', (_req, res) => {
    res.json({
      success: true,
      service: 'AI OR HUMAN? API',
      status: 'ok',
      health: '/api/health',
    });
  });

  const port = Number(process.env.PORT) || 5000;

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`[AI OR HUMAN? API] Listening on port ${port}`);
  });
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[Server Error] Port ${port} is already in use. Stop the existing server process or set a different PORT.`
      );
      process.exit(1);
    }
    console.error('[Server Error]', err);
    process.exit(1);
  });
}

startStandaloneServer().catch((err) => {
  console.error('[Server Fatal]', err);
  process.exit(1);
});
