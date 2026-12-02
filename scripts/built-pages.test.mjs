import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startBuiltPages } from './built-pages.mjs';

const statusWithHost = (url, host) => new Promise((resolve, reject) => {
  const req = request(url, { headers: { Host: host } }, (res) => {
    res.resume();
    res.on('end', () => resolve(res.statusCode));
  });
  req.on('error', reject);
  req.end();
});

test('HTTP exposes only built pages, on isolated loopback origins, and closes both listeners', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'bazisaz-pages-'));
  const editor = join(dir, 'editor.html');
  const player = join(dir, 'index.html');
  let pages;
  try {
    await writeFile(editor, '<html>editor</html>');
    await writeFile(player, '<html>player</html>');
    await writeFile(join(dir, 'secret.txt'), 'not served');
    pages = await startBuiltPages({ editor, player, transport: 'http' });
    const editorUrl = new URL(pages.editor);
    const playerUrl = new URL(pages.player);
    assert.equal(editorUrl.hostname, '127.0.0.1');
    assert.equal(playerUrl.hostname, '127.0.0.1');
    assert.notEqual(editorUrl.origin, playerUrl.origin);
    for (const [url, body] of [[pages.editor, '<html>editor</html>'], [pages.player, '<html>player</html>']]) {
      const res = await fetch(url);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type'), /^text\/html/);
      assert.equal(res.headers.get('cache-control'), 'no-store');
      assert.equal(await res.text(), body);
      const head = await fetch(url, { method: 'HEAD' });
      assert.equal(head.status, 200);
      assert.equal(await head.text(), '');
      assert.equal((await fetch(url, { method: 'POST' })).status, 405);
      assert.equal((await fetch(new URL('/secret.txt', url))).status, 404);
      assert.equal((await fetch(new URL('/%2e%2e%2fsecret.txt', url))).status, 404);
      assert.equal((await fetch(new URL('/favicon.ico', url))).status, 204);
      assert.equal(await statusWithHost(url, 'other.example'), 403);
    }
    assert.equal((await fetch(new URL('/index.html', pages.editor))).status, 404);
    assert.equal((await fetch(new URL('/editor.html', pages.player))).status, 404);
    await pages.close();
    await pages.close();
    await assert.rejects(fetch(pages.editor));
    await assert.rejects(fetch(pages.player));
  } finally {
    await pages?.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('file transport retains legacy URLs and rejects unknown modes', async () => {
  const editor = join(tmpdir(), 'editor.html');
  const player = join(tmpdir(), 'index.html');
  const pages = await startBuiltPages({ editor, player, transport: 'file' });
  assert.equal(pages.editor, pathToFileURL(editor).href);
  assert.equal(pages.player, pathToFileURL(player).href);
  await pages.close();
  await assert.rejects(startBuiltPages({ editor, player, transport: 'invalid' }), /http or file/);
});
