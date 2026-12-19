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

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AI OR HUMAN?] Full-stack server running at http://0.0.0.0:${PORT}`);
  });
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[Server Error] Port ${PORT} is already in use. Stop the existing server process or set a different PORT in .env.`
      );
      process.exit(1);
    }
    console.error('[Server Error]', err);
    process.exit(1);
  });
}

startUnifiedServer().catch((err) => {
  console.error('[Server Fatal]', err);
  process.exit(1);
});
