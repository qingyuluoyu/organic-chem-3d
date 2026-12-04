const { createServer } = require('node:http');
const { readFile, readdir } = require('node:fs/promises');
const { resolve, extname } = require('node:path');
const { gzipSync } = require('node:zlib');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const dist = resolve(__dirname, '..', 'dist');
const before = process.argv[2];
const viewport = { width: 390, height: 844 };
const contentTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' };
const profiles = [
  { name: '10 Mbps', downMbps: 10, upMbps: 2, latency: 40 },
  { name: '限速 4G', downMbps: 1.6, upMbps: 0.75, latency: 150 },
];
const runs = 5;

async function serveBuild(directory) {
  const assets = await readdir(resolve(directory, 'assets'));
  const paths = ['index.html', ...assets.map(filename => 'assets/' + filename)];
  const files = new Map(await Promise.all(paths.map(async path => [
    '/' + path,
    {
      body: gzipSync(await readFile(resolve(directory, path))),
      type: contentTypes[extname(path)] || 'application/octet-stream',
    },
  ])));
  const server = createServer((req, res) => {
    const filename = new URL(req.url, 'http://localhost').pathname;
    const file = files.get(filename === '/' ? '/index.html' : filename);
    if (!file) return res.writeHead(404).end();
    res.writeHead(200, {
      'Content-Type': file.type,
      'Content-Encoding': 'gzip',
      'Content-Length': file.body.length,
      'Cache-Control': 'no-store',
    }).end(file.body);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return server;
}

function observeFirstMoleculeFrame() {
  let seen = false;
  // Standard atom spheres use SphereGeometry(radius, 32, 32), 5,952 indices.
  // Ignore shadow-map draws and wait one animation frame after the visible draw.
  const contexts = [window.WebGL2RenderingContext, window.WebGLRenderingContext].filter(Boolean);
  for (const Context of contexts) {
    const original = Context.prototype.drawElements;
    Context.prototype.drawElements = function (mode, count, type, offset) {
      original.call(this, mode, count, type, offset);
      if (seen || count !== 5952 || this.getParameter(this.FRAMEBUFFER_BINDING) !== null ||
          !(this.canvas instanceof HTMLCanvasElement) || !this.canvas.closest('.lab-stage')) return;
      seen = true;
      requestAnimationFrame(() => performance.mark('lab-benchmark:draw-ready'));
    };
  }
}

async function measure(browser, url, profile) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: profile.latency,
      downloadThroughput: profile.downMbps * 1_000_000 / 8,
      uploadThroughput: profile.upMbps * 1_000_000 / 8,
      connectionType: 'cellular4g',
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(observeFirstMoleculeFrame);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() =>
      performance.getEntriesByName('first-contentful-paint').length &&
      performance.getEntriesByName('lab-benchmark:draw-ready').length);
    return await page.evaluate(() => ({
      fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0].startTime),
      moleculeMs: Math.round(performance.getEntriesByName('lab-benchmark:draw-ready')[0].startTime),
      javascriptGzipBytes: performance.getEntriesByType('resource')
        .filter(entry => entry.name.endsWith('.js')).reduce((total, entry) => total + entry.encodedBodySize, 0),
    }));
  } finally {
    await context.close();
  }
}

function values(samples, metric) {
  const sorted = samples.map(sample => sample[metric]).sort((a, b) => a - b);
  return { median: sorted[Math.floor(sorted.length / 2)], min: sorted[0], max: sorted.at(-1) };
}

async function main() {
  const versions = before ? [['优化前', resolve(before)], ['优化后', dist]] : [['当前', dist]];
  const servers = [];
  let browser;
  try {
    for (const [name, directory] of versions) {
      const server = await serveBuild(directory);
      servers.push({ name, server, url: 'http://127.0.0.1:' + server.address().port });
    }
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      headless: true,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    const results = profiles.flatMap(profile => servers.map(({ name, url }) => ({
      profile, version: name, url, samples: [],
    })));
    for (let iteration = 0; iteration < runs; iteration++) {
      for (const { profile, samples, url } of results) samples.push(await measure(browser, url, profile));
    }
    console.log(JSON.stringify({
      browser: browser.version(), viewport, deviceScaleFactor: 2, cpuThrottling: 4, runs,
      results: results.map(({ profile, version, samples }) => ({
        profile, version, samples, fcpMs: values(samples, 'fcpMs'), moleculeMs: values(samples, 'moleculeMs'),
      })),
    }, null, 2));
  } finally {
    try { await browser?.close(); } finally { servers.forEach(({ server }) => server.close()); }
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
