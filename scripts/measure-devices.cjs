const { createServer } = require('node:http');
const { randomBytes } = require('node:crypto');
const { appendFileSync, existsSync, readFileSync } = require('node:fs');
const { extname, join, resolve } = require('node:path');
const { gzipSync } = require('node:zlib');

const [before, after] = process.argv.slice(2);
if (!before || !after) throw new Error('Usage: node scripts/measure-devices.cjs <before-dist> <after-dist>');
const builds = [resolve(before), resolve(after)];
const host = process.env.MOBILE_LAN_HOST || '127.0.0.1';
const port = Number(process.env.MOBILE_LAN_PORT || 5294);
const token = randomBytes(8).toString('hex');
const entry = '/' + token + '/';
const runs = 5;
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

function send(res, code, text, type = mime['.html']) {
  const payload = gzipSync(text);
  res.writeHead(code, { 'Content-Type': type, 'Content-Encoding': 'gzip', 'Content-Length': payload.length, 'Cache-Control': 'no-store' });
  res.end(payload);
}

function documentPage(content) {
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<title>分子实验室手机基准</title><style>body{font:16px system-ui;margin:32px;line-height:1.6}a{color:#234cad}</style>'
    + '<h1>分子实验室手机基准</h1>' + content + '</html>';
}

function observeDeviceSample(config) {
  const clock = () => Math.round(performance.now());
  const afterPaint = callback => requestAnimationFrame(() => requestAnimationFrame(callback));
  const timings = {};
  let captured = false;
  let done = false;
  const root = document.documentElement;
  const observer = new MutationObserver(() => {
    if (!document.querySelector('.reaction-heading h1')) return;
    observer.disconnect();
    afterPaint(() => {
      timings.headingMs = clock();
      if (timings.moleculeMs !== undefined) finish();
    });
  });
  observer.observe(root, { childList: true, subtree: true });

  for (const Context of [window.WebGL2RenderingContext, window.WebGLRenderingContext].filter(Boolean)) {
    const draw = Context.prototype.drawElements;
    Context.prototype.drawElements = function (mode, count, type, offset) {
      draw.call(this, mode, count, type, offset);
      if (captured || count !== 5952 || this.getParameter(this.FRAMEBUFFER_BINDING) !== null ||
          !(this.canvas instanceof HTMLCanvasElement) || !this.canvas.closest('.lab-stage')) return;
      captured = true;
      requestAnimationFrame(() => {
        timings.moleculeMs = clock();
        if (timings.headingMs !== undefined) finish();
      });
    };
  }

  async function finish() {
    if (done) return;
    done = true;
    const device = /Android/i.test(navigator.userAgent) ? 'Android' : /iPhone/i.test(navigator.userAgent) ? 'iPhone' : 'other';
    const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
    const sample = {
      ...timings, fcpMs: typeof fcp === 'number' ? Math.round(fcp) : null, device,
      width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio,
      hidden: document.visibilityState !== 'visible', session: config.session, index: config.index,
      javascriptGzipBytes: performance.getEntriesByType('resource')
        .filter(item => item.name.endsWith('.js')).reduce((total, item) => total + item.encodedBodySize, 0),
    };
    const response = await fetch(config.report, { method: 'POST', body: JSON.stringify(sample) });
    if (response.ok) location.replace(config.next);
  }

  setTimeout(finish, 18000);
}

function validIndex(index) {
  return Number.isInteger(index) && index >= 0 && index < runs * 2;
}

function validSession(value) {
  return typeof value === 'string' && /^[a-f0-9]{12}$/.test(value);
}

function sampleUrl(session, index) {
  return entry + (index % 2 === 0 ? 'before/' : 'after/') + '?session=' + session + '&i=' + index;
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === entry) {
      if (!builds.every(dir => existsSync(join(dir, 'index.html')))) {
        return send(res, 200, documentPage('<p>优化版正在构建，页面会自动刷新。</p><script>setTimeout(()=>location.reload(),2500)</script>'));
      }
      const session = randomBytes(6).toString('hex');
      return send(res, 200, documentPage('<p>将交替加载优化前后版本，各 5 次。请保持屏幕点亮，页面会自动完成。</p><a href="'
        + sampleUrl(session, 0).replace('&', '&amp;') + '">开始手机测速</a>'));
    }

    if (url.pathname === entry + 'done') {
      return send(res, 200, documentPage('<p>测速完成，可以关闭此页。</p>'));
    }

    if (url.pathname === entry + 'sample' && req.method === 'POST') {
      let body = '';
      for await (const data of req) {
        body += data;
        if (body.length > 2048) return send(res, 413, '');
      }
      const sample = JSON.parse(body);
      if (!validSession(sample.session) || !validIndex(sample.index) ||
          !['Android', 'iPhone', 'other'].includes(sample.device)) return send(res, 400, '');
      const line = JSON.stringify({ ...sample, build: sample.index % 2 ? 'after' : 'before' });
      if (process.env.MOBILE_RESULTS_FILE) appendFileSync(process.env.MOBILE_RESULTS_FILE, line + '\n');
      console.log(line);
      return send(res, 200, 'OK', 'text/plain');
    }

    const pageMatch = url.pathname.slice(entry.length).match(/^(before|after)\/(?:(assets\/[\w.-]+))?$/);
    if (!url.pathname.startsWith(entry) || !pageMatch) return send(res, 404, 'Not found');
    const dir = builds[pageMatch[1] === 'before' ? 0 : 1];
    if (pageMatch[2]) {
      return send(res, 200, readFileSync(join(dir, pageMatch[2])), mime[extname(pageMatch[2])]);
    }
    const session = url.searchParams.get('session');
    const index = Number(url.searchParams.get('i'));
    if (!validIndex(index) || !validSession(session) ||
        (index % 2 ? 'after' : 'before') !== pageMatch[1]) return send(res, 400, 'Invalid run');

    const next = index + 1 < runs * 2 ? sampleUrl(session, index + 1) : entry + 'done';
    const input = JSON.stringify({ session, index, next, report: entry + 'sample' });
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    return send(res, 200, html.replace('</title>', '</title><script>(' + observeDeviceSample.toString() + ')(' + input + ')</script>'));
  } catch {
    return send(res, 500, '无法读取测速页面');
  }
});

server.listen(port, host, () => console.log('http://' + host + ':' + port + entry));
