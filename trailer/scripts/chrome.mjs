// Headless, muted Chrome. Finds Chrome by itself on Mac, Windows and Linux; CHROME_PATH overrides it.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { pathToFileURL } from 'url'; import puppeteer from 'puppeteer-core';

function walk(dir, names, depth) {
  if (depth < 0 || !fs.existsSync(dir)) return null;
  const list = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => b.name.localeCompare(a.name, 'en', { numeric: true }));
  for (const e of list) if (e.isFile() && names.includes(e.name)) return path.join(dir, e.name);
  for (const e of list) if (e.isDirectory()) { const f = walk(path.join(dir, e.name), names, depth - 1); if (f) return f; }
  return null;
}
export function findChrome() {
  if (process.env.CHROME_PATH) {
    if (fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
    console.log('CHROME_PATH points to a file that does not exist, looking for Chrome instead.');
  }
  const cache = path.join(os.homedir(), '.cache', 'puppeteer'), env = process.env;
  const own = walk(path.join(cache, 'chrome-headless-shell'), ['chrome-headless-shell', 'chrome-headless-shell.exe'], 4)
    || walk(path.join(cache, 'chrome'), ['Google Chrome for Testing', 'chrome', 'chrome.exe'], 7);
  if (own) return own;
  const win = [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean);
  const list = process.platform === 'darwin'
    ? ['', os.homedir()].flatMap(h => ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].map(n => `${h}/Applications/${n}.app/Contents/MacOS/${n}`))
    : process.platform === 'win32'
      ? win.flatMap(b => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe', 'BraveSoftware/Brave-Browser/Application/brave.exe'].map(n => path.join(b, n)))
      : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].flatMap(n => ['/usr/bin/', '/usr/local/bin/', '/snap/bin/'].map(d => d + n));
  const hit = list.find(p => fs.existsSync(p));
  if (hit) return hit;
  console.error('No Chrome found. Run this once, then try again:\n  npx puppeteer browsers install chrome-headless-shell');
  process.exit(1);
}
// The graphics backend differs per system. The last one draws without a graphics card: slow, but it works everywhere.
const BACKENDS = { darwin: ['metal', 'swiftshader'], win32: ['d3d11', 'swiftshader'], linux: ['default', 'swiftshader'] };
export async function open(file, query = '') {
  const executablePath = findChrome(); let last = 'unknown error';
  for (const gl of process.env.ANGLE ? [process.env.ANGLE] : BACKENDS[process.platform] || BACKENDS.linux) {
    let browser;
    try {
      const args = ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--hide-scrollbars', '--force-color-profile=srgb'];
      if (gl !== 'default') args.push('--use-angle=' + gl);
      if (gl === 'swiftshader') args.push('--enable-unsafe-swiftshader');
      if (process.platform === 'linux') args.push('--no-sandbox', '--disable-dev-shm-usage');
      browser = await puppeteer.launch({ executablePath, headless: 'shell', args, protocolTimeout: 600000 });
      const page = await browser.newPage(); const errors = [];
      page.on('console', m => { if (['error', 'warning', 'warn'].includes(m.type())) errors.push(m.text().slice(0, 700)); });
      page.on('pageerror', e => errors.push('PAGEERROR ' + (e.stack || e).toString().slice(0, 700)));
      if (!await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))) throw new Error('no WebGL2 with the ' + gl + ' backend');
      await page.setViewport({ width: 1920, height: 1080 });
      await page.goto(pathToFileURL(file).href + query);
      try { await page.waitForFunction('window.ready===true', { timeout: 120000 }); } catch (e) { errors.push('NOT READY'); }
      if (gl === 'swiftshader') console.log('No graphics card available, drawing on the processor. This is slow: make a small proof first (--scale .5 --n 8 --fps 30).');
      return { browser, page, errors };
    } catch (e) { last = e.message; await browser?.close().catch(() => {}); }
  }
  console.error('Chrome could not draw the film: ' + last + '\nChrome used: ' + executablePath + '\nYou can still open film.html in your browser, it plays the film live.');
  process.exit(1);
}
