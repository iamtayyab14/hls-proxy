const http = require('http');
const https = require('https');
const url = require('url');

const PORT = process.env.PORT || 4000;

http.createServer((req, res) => {
  const query = url.parse(req.url, true).query;
  const targetUrl = query.url;

  if (!targetUrl) {
    res.writeHead(400);
    res.end('url parameter required');
    return;
  }

  const options = {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
      'Referer': 'https://www.google.com/',
      'Origin': 'https://www.google.com',
    }
  };

  https.get(targetUrl, options, (proxyRes) => {
    const isM3u8 = targetUrl.includes('.m3u8');
    const proxyBase = `https://${req.headers.host}`;

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', isM3u8 ? 'application/vnd.apple.mpegurl' : 'video/MP2T');

    if (isM3u8) {
      let body = '';
      proxyRes.on('data', chunk => body += chunk);
      proxyRes.on('end', () => {
        const baseUrl = targetUrl.substring(0, targetUrl.lastIndexOf('/') + 1);
        const rewritten = body.split('\n').map(line => {
          line = line.trim();
          if (line && !line.startsWith('#')) {
            const abs = line.startsWith('http') ? line : baseUrl + line;
            return `${proxyBase}/?url=${encodeURIComponent(abs)}`;
          }
          return line;
        }).join('\n');
        res.end(rewritten);
      });
    } else {
      proxyRes.pipe(res);
    }
  }).on('error', (e) => {
    res.writeHead(500);
    res.end('Error: ' + e.message);
  });

}).listen(PORT, () => {
  console.log(`Proxy running on port ${PORT}`);
});
