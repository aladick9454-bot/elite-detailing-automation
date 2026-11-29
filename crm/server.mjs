
import http from 'node:http';
import { readFile } from 'node:fs/promises';

const files = {
  '/': ['index.html', 'text/html'],
  '/style.css': ['style.css', 'text/css'],
  '/app.js': ['app.js', 'text/javascript']
};

const server = http.createServer(async (req, res) => {
  try {
    const path = new URL(
      req.url,
      'http://localhost'
    ).pathname;

    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'GET') {
      res.writeHead(405);
      return res.end('Method not allowed');
    }

    if (path === '/api/leads') {
      const response = await fetch(
        process.env.CRM_API_URL,
        {
          headers: {
            'X-CRM-Key': process.env.CRM_API_KEY
          },
          signal: AbortSignal.timeout(10000)
        }
      );

      if (!response.ok) {
        throw new Error('CRM API HTTP ' + response.status);
      }

      const data = await response.json();

      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8'
      });

      return res.end(JSON.stringify(data));
    }

    if (!files[path]) {
      res.writeHead(404);
      return res.end('Not found');
    }

    const [file, type] = files[path];

    const content = await readFile(
      new URL(file, import.meta.url)
    );

    res.writeHead(200, {
      'Content-Type': type + '; charset=utf-8'
    });

    res.end(content);

  } catch (error) {
    console.error(error.message);

    res.writeHead(500, {
      'Content-Type': 'application/json'
    });

    res.end(JSON.stringify({
      error: 'CRM service unavailable'
    }));
  }
});

server.listen(5500, '127.0.0.1', () => {
  console.log('CRM: http://localhost:5500');
});
