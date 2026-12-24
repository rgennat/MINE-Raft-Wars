import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import express from 'express';
import { attachGame } from './sockets.js';

const dist = join(dirname(fileURLToPath(import.meta.url)), '../client/dist');
const port = Number(process.env.PORT) || 3000;

const app = express();
app.disable('x-powered-by');
app.use(compression());
app.get('/healthz', (_req, res) => res.json({ ok: true }));

if (!existsSync(join(dist, 'index.html'))) {
  console.warn('client/dist is missing. Run `npm run build` first.');
}
app.use('/assets', express.static(join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
app.use(express.static(dist, { index: false }));
app.get('*', (_req, res) => res.set('Cache-Control', 'no-cache').sendFile(join(dist, 'index.html')));

const server = createServer(app);
const { rooms } = attachGame(server);
server.listen(port, '0.0.0.0', () => console.log(`MINE Raft Wars is running on http://localhost:${port}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    rooms.dispose();
    server.close(() => process.exit(0));
    server.closeAllConnections();
  });
}
