// Headless Chrome for the tests and for the agents' tools (scripts/game.mjs, server/mcp.mjs). Writes nothing.
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { startBuiltPages } from './built-pages.mjs';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const transports = new WeakMap();
/**
 * GLOBAL TRANSPORT SWITCH (added with the playtest lab, PR #2; documented 2026-12-04). Every page any test or tool
 * opens at this checkout's built `dist/index.html` or `dist-editor/editor.html` file URL is served instead over a
 * private loopback HTTP server (scripts/built-pages.mjs), because managed cloud Chromium refuses file:// navigation.
 * Only those two exact files are mapped (query and hash kept); every other URL is opened as given. One server pair
 * per browser, closed with it. BAZISAZ_BROWSER_TRANSPORT=file turns the mapping off everywhere (the old behaviour).
 */
export async function builtUrl(browser, given) {
  const url = new URL(given);
  if (url.protocol !== 'file:' || process.env.BAZISAZ_BROWSER_TRANSPORT === 'file') return given;
  const path = fileURLToPath(url);
  const which = path === resolve(root, 'dist/index.html') ? 'player' : path === resolve(root, 'dist-editor/editor.html') ? 'editor' : null;
  if (!which) return given;
  if (!transports.has(browser)) {
    const pending = startBuiltPages({ editor: resolve(root, 'dist-editor/editor.html'), player: resolve(root, 'dist/index.html') });
    transports.set(browser, pending);
    const close = browser.close.bind(browser);
    browser.close = async () => { try { await close(); } finally { await (await pending).close(); } };
    browser.once('disconnected', () => void pending.then((p) => p.close()).catch(() => {}));
  }
  const pages = await transports.get(browser);
  return pages[which] + url.search + url.hash;
}

// TIME_SCALE=3 (set on GitHub's computers, which run the games slower than this laptop): every pause and
// every "wait at most" lasts three times as long. Nothing is checked against the clock itself.
export const TIME_SCALE = Number(process.env.TIME_SCALE ?? 1) || 1;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms * TIME_SCALE));

export function launch() {
  const defaultChrome = process.platform === 'win32'
    ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => existsSync(p)) ?? '/usr/bin/google-chrome';
  return puppeteer.launch({
    // Set CHROME_PATH if Chrome is installed somewhere else.
    executablePath: process.env.CHROME_PATH ?? defaultChrome,
    headless: true,
    // A busy computer can take minutes over a big game; the tools wait rather than fail half-way.
    protocolTimeout: 600000,
    args: [
      '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      // LOW_MEMORY=1: slower, but leaves room for other programs (pages share one renderer, a smaller JS heap).
      ...(process.env.LOW_MEMORY ? ['--renderer-process-limit=1', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--js-flags=--max-old-space-size=512'] : []),
    ],
  });
}

/** Opens a page and collects any errors it logs. */
export async function openPage(browser, url, { viewport, project, adaptiveGraphics = false, fill = false, freshStorage = false, standaloneEditor = false, networkDiagnostics = false, manual = false, watermark = true, playOptions = null, storage = null, recorder = false, init = null } = {}) {
  const original = url;
  url = await builtUrl(browser, url);
  standaloneEditor ||= original !== url && fileURLToPath(new URL(original)) === resolve(root, 'dist-editor/editor.html');
  const page = await browser.newPage();
  await page.setViewport(viewport ?? { width: 412, height: 915, deviceScaleFactor: 1 });
  const errors = [];
  // Uncaught errors of the page itself (the game's code), apart from console noise and network failures.
  const pageErrors = [];
  page.on('pageerror', (e) => { errors.push(String(e)); pageErrors.push(String(e)); });
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  // Every http(s) request, from before navigation: a check can then see what a page asked for while it started.
  const requests = [];
  if (networkDiagnostics) {
    page.on('request', (request) => {
      if (/^https?:/.test(request.url())) requests.push({ method: request.method(), url: request.url() });
    });
    page.on('response', (response) => {
      if (response.status() >= 400 && /^https?:/.test(response.url())) {
        errors.push(`HTTP ${response.status()} ${response.request().method()} ${response.url()}`);
      }
    });
    page.on('requestfailed', (request) => {
      const reason = request.failure()?.errorText;
      if (/^https?:/.test(request.url()) && reason !== 'net::ERR_ABORTED') {
        errors.push(`${request.method()} ${request.url()}: ${reason ?? 'request failed'}`);
      }
    });
  }
  // Set before the editor's scripts execute, so it never polls the live editor API.
  if (standaloneEditor) await page.evaluateOnNewDocument(() => (window.__BAZISAZ_STANDALONE_EDITOR__ = true));
  if (!watermark) await page.evaluateOnNewDocument(() => (window.__WATERMARK__ = false));
  if (manual) await page.evaluateOnNewDocument(() => (window.__BAZISAZ_MANUAL_CLOCK__ = true));
  if (project) await page.evaluateOnNewDocument((p) => (window.__GAME_PROJECT__ = p), project);
  // As on a phone that never played it: nothing saved by an earlier try (best scores, unlocked levels...).
  if (freshStorage) await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch { /* none */ } });
  // M3.C replay: the saved values a recording started from, put back before the game reads them.
  if (storage) await page.evaluateOnNewDocument((entries) => { try { for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v); } catch { /* none */ } }, storage);
  // M3.C: gameplay seed and recorded settings, before the game is made.
  if (playOptions) await page.evaluateOnNewDocument((o) => (window.__BAZISAZ_PLAY_OPTIONS__ = o), playOptions);
  if (recorder) await page.evaluateOnNewDocument(() => (window.__BAZISAZ_RECORDER__ = true));
  // A test's own browser stand-ins (share sheet, storage quota...), installed before the page's scripts.
  if (init) await page.evaluateOnNewDocument(init.fn, init.arg ?? null);
  // Headless Chrome runs slowly; the player would drop its costly effects, which the tests check.
  if (!adaptiveGraphics) await page.evaluateOnNewDocument(() => (window.__LIGHTEN__ = false));
  // The checks work in the design's own coordinates: the screen is not filled unless a check asks for it.
  if (!fill) await page.evaluateOnNewDocument(() => (window.__FILL__ = false));
  try {
    const response = await page.goto(url);
    if (/^https?:/.test(url) && response && !response.ok()) throw new Error(`HTTP ${response.status()}`);
    return { page, errors, pageErrors, requests };
  } catch (error) {
    await page.close().catch(() => {});
    throw new Error(`Could not open ${url}: ${error.message}`, { cause: error });
  }
}
