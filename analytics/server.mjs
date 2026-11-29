
import http from 'node:http';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT || 5501);

const WEBHOOK_URL =
  process.env.ANALYTICS_WEBHOOK_URL;

const API_KEY =
  process.env.ANALYTICS_API_KEY;

if (!WEBHOOK_URL || !API_KEY) {
  throw new Error('Missing analytics configuration');
}

const files = {
  '/': ['index.html', 'text/html'],
  '/style.css': ['style.css', 'text/css'],
  '/app.js': ['app.js', 'text/javascript']
};

const periods = new Set([
  'today',
  'yesterday',
  'week',
  'last_week',
  'month',
  'last_month'
]);

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });

  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(
      req.url,
      `http://127.0.0.1:${PORT}`
    );

    if (req.method !== 'GET') {
      return json(res, 405, {
        error: 'Method not allowed'
      });
    }

    if (url.pathname === '/api/analytics') {
      const period =
        url.searchParams.get('period') || 'today';

      if (!periods.has(period)) {
        return json(res, 400, {
          error: 'Invalid period'
        });
      }

      const response = await fetch(WEBHOOK_URL, {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
          'X-Analytics-Key': API_KEY
        },

        body: JSON.stringify({ period }),

        signal: AbortSignal.timeout(20000)
      });

      if (!response.ok) {
        throw new Error(
          `n8n returned HTTP ${response.status}`
        );
      }

      return json(
        res,
        200,
        await response.json()
      );
    }

    if (!Object.hasOwn(files, url.pathname)) {
      return json(res, 404, {
        error: 'Not found'
      });
    }

    const [filename, type] = files[url.pathname];

    const filepath = fileURLToPath(
      new URL(filename, import.meta.url)
    );

    const content = await fs.readFile(filepath);

    res.writeHead(200, {
      'Content-Type': `${type}; charset=utf-8`,
      'X-Content-Type-Options': 'nosniff'
    });

    res.end(content);

  } catch (error) {
    console.error(error.message);

    json(res, 502, {
      error: 'Analytics service unavailable'
    });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(
    `Analytics: http://127.0.0.1:${PORT}`
  );
});
