import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './lib/env.js';
import { apiRouter } from './routes/api.routes.js';
import { startScheduler } from './jobs/scheduler.js';

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiRouter);

const frontendBuildPath = path.resolve(__dirname, '../../frontend/dist');
app.use(express.static(frontendBuildPath));
app.get('*', (_req, res) => {
  res.sendFile(path.join(frontendBuildPath, 'index.html'), (error) => {
    if (error) res.status(404).json({ message: 'Frontend not built yet. Run npm run build or use npm run dev.' });
  });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  const message = error instanceof Error ? error.message : 'Internal server error';
  res.status(500).json({ error: message });
});

app.listen(env.PORT, async () => {
  console.log(`API running on http://localhost:${env.PORT}`);
  await startScheduler();
});
