import http from 'node:http';
import { parseQueryWithRetry, parseQueryStream } from './services/deepseekService.js';

const PORT = process.env.PORT || 3001;

/**
 * HTTP API 服务
 * POST /api/excavate        - 非流式，返回完整 JSON
 * POST /api/excavate/stream - 流式 SSE，透传思考过程
 */
const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // 流式接口
  if (req.method === 'POST' && req.url === '/api/excavate/stream') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', async () => {
      try {
        const { query } = JSON.parse(body);

        if (!query || typeof query !== 'string') {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'query is required' }));
          return;
        }

        // 流式响应
        await parseQueryStream(query, res);
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: false,
            error: e instanceof Error ? e.message : String(e),
          })
        );
      }
    });
    return;
  }

  // 非流式接口
  if (req.method === 'POST' && req.url === '/api/excavate') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', async () => {
      try {
        const { query, currentDate } = JSON.parse(body);

        if (!query || typeof query !== 'string') {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'query is required' }));
          return;
        }

        const excavate = await parseQueryWithRetry(query);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: true,
            excavate,
            dateOrImportMonth: currentDate || getCurrentDate(),
            checklist: [],
          })
        );
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: false,
            excavate: [],
            error: e instanceof Error ? e.message : String(e),
          })
        );
      }
    });
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not Found' }));
});

function getCurrentDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

server.listen(PORT, () => {
  console.log(`API Server running at http://localhost:${PORT}`);
  console.log(`POST /api/excavate        - 非流式`);
  console.log(`POST /api/excavate/stream - 流式 SSE（透传思考过程）`);
});
