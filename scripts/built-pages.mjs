// The two Vite builds are self-contained HTML files. Serve only those files, never the repository or games.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

async function serve(file, route) {
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // Reject foreign Host headers (including DNS rebinding) and never expose an arbitrary file path.
    if (req.headers.host !== `127.0.0.1:${server.address().port}`) {
      res.writeHead(403).end();
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    if (req.url === '/favicon.ico') {
      res.writeHead(204).end();
      return;
    }
    if (new URL(req.url, 'http://localhost').pathname !== route) {
      res.writeHead(404).end();
      return;
    }
    try {
      const html = await readFile(file);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': html.length });
      res.end(req.method === 'HEAD' ? undefined : html);
    } catch {
      res.writeHead(500).end('Could not read the built HTML file. Run npm run build.');
    }
  });
  await new Promise((ok, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      ok();
    });
  });
  let closing;
  return {
    url: `http://127.0.0.1:${server.address().port}${route}`,
    close() {
      return closing ??= new Promise((ok, reject) => {
        server.close((error) => error ? reject(error) : ok());
        server.closeAllConnections();
      });
    },
  };
}

/** Separate loopback origins keep the editor and player's localStorage isolated. */
export async function startBuiltPages({ editor, player, transport = process.env.BAZISAZ_BROWSER_TRANSPORT ?? 'http' }) {
  if (transport === 'file') {
    return { transport, editor: pathToFileURL(editor).href, player: pathToFileURL(player).href, close: async () => {} };
  }
  if (transport !== 'http') throw new Error('BAZISAZ_BROWSER_TRANSPORT must be http or file.');
  const a = await serve(editor, '/editor.html');
  try {
    const b = await serve(player, '/index.html');
    return { transport, editor: a.url, player: b.url, close: async () => { await Promise.all([a.close(), b.close()]); } };
  } catch (error) {
    await a.close();
    throw error;
  }
}
