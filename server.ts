import 'dotenv/config';
import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { connectDatabase } from './server/config/database.js';
import { seedInitialData } from './server/utils/seedData.js';
import { createApiApp } from './server/app.js';

async function startUnifiedServer() {
  await connectDatabase();
  await seedInitialData();

  const app = createApiApp();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AI OR HUMAN?] Full-stack server running at http://0.0.0.0:${PORT}`);
  });
}

startUnifiedServer().catch((err) => {
  console.error('[Server Fatal]', err);
  process.exit(1);
});
