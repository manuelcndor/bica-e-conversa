import express from 'express';
import { createTutor } from './tutor.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.use('/api/tutor', createTutor(process.env));

const distDir = path.join(__dirname, 'dist');

app.use(
  '/audio',
  express.static(path.join(distDir, 'audio'), {
    maxAge: '7d',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('Accept-Ranges', 'bytes');
    },
  })
);

app.use(
  express.static(distDir, {
    maxAge: '1h',
    index: 'index.html',
  })
);

app.get('/healthz', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, host, () => {
  console.log(`Bica & Conversa listo en http://localhost:${port}`);
});
