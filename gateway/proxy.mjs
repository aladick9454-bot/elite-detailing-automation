
import http from 'node:http';

const PORT = 8787;

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  const allowed =
    url.pathname.startsWith('/webhook/') ||
    url.pathname.startsWith('/webhook-test/');

  if (!allowed) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const headers = {
    ...req.headers,
    host: 'localhost:5678'
  };

  delete headers.connection;

  const upstream = http.request({
    hostname: '127.0.0.1',
    port: 5678,
    path: url.pathname + url.search,
    method: req.method,
    headers
  }, response => {
    res.writeHead(
      response.statusCode || 502,
      response.headers
    );

    response.pipe(res);
  });

  upstream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(502);
    }

    res.end('n8n unavailable');
  });

  req.pipe(upstream);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Gateway: http://127.0.0.1:${PORT}`);
});
