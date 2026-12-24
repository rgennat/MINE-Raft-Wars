import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createVite } from 'vite';
import { attachGame } from '../sockets.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '../../client');
const port = Number(process.env.PORT) || 3000;

const app = express();
const server = createServer(app);
const vite = await createVite({ root, configFile: join(root, 'vite.config.js'), server: { middlewareMode: true, hmr: { server } }, appType: 'spa' });
app.use(vite.middlewares);
attachGame(server);
server.listen(port, () => console.log(`Dev server on http://localhost:${port}`));
