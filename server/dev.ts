import '../scripts/env.js';
import { createServer } from 'node:http';
import handler from './index.js';
import { sweepExpired } from './exam/engine.js';

const port = Number(process.env.API_PORT || 3001);
createServer((req, res) => { handler(req, res); }).listen(port, () => console.log(`API iSQL Lab chạy tại http://localhost:${port}`));
setInterval(() => { sweepExpired().catch(() => {}); }, 30_000);
