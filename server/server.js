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

  app.listen(port, '0.0.0.0', () => {
    console.log(`[AI OR HUMAN? API] Listening on port ${port}`);
  });
}

startStandaloneServer().catch((err) => {
  console.error('[Server Fatal]', err);
  process.exit(1);
});
