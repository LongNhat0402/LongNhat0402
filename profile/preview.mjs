import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const CARDS_DIR = path.join(__dirname, 'cards');

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function cardSrc(name, theme, inlineDataUri) {
  const filename = `${name}-${theme}.svg`;
  if (!inlineDataUri) {
    return `/cards/${filename}`;
  }
  const svg = await readFile(path.join(CARDS_DIR, filename), 'utf8');
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}

async function renderStackHtml(config, theme, inlineDataUri) {
  const img = async (name, alt, w) =>
    `<img src="${await cardSrc(name, theme, inlineDataUri)}" alt="${escHtml(alt)}" style="width:${w};height:auto;display:inline-block;vertical-align:top;">`;

  const projectRows = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const pair = config.projects.slice(i, i + 2);
    const items = await Promise.all(
      pair.map(async (p) => {
        const slug = `project-${slugify(p.name)}`;
        return `<a href="${escHtml(p.url)}" target="_blank" rel="noopener" style="width:49%;display:inline-block;">${await img(slug, p.name, '100%')}</a>`;
      })
    );
    projectRows.push(`<div class="row pair">${items.join('')}</div>`);
  }

  const linkItems = await Promise.all(
    config.links.map(async (l) => {
      const slug = `link-${slugify(l.name)}`;
      return `<a href="${escHtml(l.url)}" target="_blank" rel="noopener" style="width:23.5%;display:inline-block;">${await img(slug, l.name, '100%')}</a>`;
    })
  );

  return `
    <div class="gh-readme ${theme}">
      <div class="gh-header">
        <span class="gh-file">${escHtml(config.username)} / README.md</span>
        <span class="gh-badge">${theme === 'light' ? 'Light mode' : 'Dark mode'} · 896px GitHub width</span>
      </div>
      <div class="gh-body">
        <div class="row">${await img('header', `${config.name} header`, '100%')}</div>
        <div class="row">${await img('about', 'About git log', '100%')}</div>
        <div class="row">${await img('stack', 'Tech stack', '100%')}</div>
        <div class="row pair">
          ${await img('stats', 'GitHub stats', '49%')}
          ${await img('languages', 'Languages', '49%')}
        </div>
        <div class="row">${await img('streak', 'Contribution streak', '100%')}</div>
        <div class="row">
          <a href="${escHtml(config.projectsUrl)}" target="_blank" rel="noopener" style="display:block;width:100%;">
            ${await img('projects-header', 'Projects header', '100%')}
          </a>
        </div>
        ${projectRows.join('\n')}
        <div class="row links">${linkItems.join('')}</div>
        <div class="row">${await img('footer', 'Footer', '100%')}</div>
      </div>
    </div>
  `;
}

export async function buildPreviewHtml(inlineDataUri = false) {
  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  const lightHtml = await renderStackHtml(config, 'light', inlineDataUri);
  const darkHtml = await renderStackHtml(config, 'dark', inlineDataUri);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escHtml(config.username)} — GitHub Profile README Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #e9eff7;
      color: #0b131e;
      transition: background 0.2s ease;
    }
    body.mode-dark { background: #010409; color: #f0f6fc; }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 24px;
      background: rgba(15, 23, 42, 0.92);
      color: #f8fafc;
      backdrop-filter: blur(8px);
      border-bottom: 1px solid rgba(148, 163, 184, 0.2);
    }
    .toolbar h1 { margin: 0; font-size: 14px; font-weight: 600; letter-spacing: 0.02em; }
    .btns { display: flex; gap: 8px; }
    button {
      border: 1px solid rgba(148, 163, 184, 0.35);
      background: transparent;
      color: #e2e8f0;
      padding: 6px 14px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    button.active {
      background: #1463E1;
      border-color: #1463E1;
      color: #fff;
    }
    .stage {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 28px;
      padding: 28px 16px 48px;
    }
    .gh-readme {
      width: 100%;
      max-width: 896px;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid #d0d7de;
      box-shadow: 0 10px 30px rgba(11, 19, 30, 0.08);
    }
    .gh-readme.light { background: #ffffff; color: #1f2328; }
    .gh-readme.dark { background: #0d1117; color: #e6edf3; border-color: #30363d; box-shadow: 0 12px 32px rgba(0,0,0,0.45); }
    .gh-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 18px;
      font-size: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      border-bottom: 1px solid #d0d7de;
      background: #f6f8fa;
    }
    .gh-readme.dark .gh-header { background: #161b22; border-bottom-color: #30363d; color: #8b949e; }
    .gh-body { padding: 24px 32px; display: flex; flex-direction: column; gap: 12px; }
    .row { width: 100%; }
    .row.pair { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .row.links { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
    a { text-decoration: none; }
    .hidden { display: none; }
  </style>
</head>
<body class="mode-both">
  <div class="toolbar">
    <h1>${escHtml(config.username)} / README.md — Local Preview</h1>
    <div class="btns">
      <button id="btn-both" class="active" onclick="setMode('both')">Light + Dark</button>
      <button id="btn-light" onclick="setMode('light')">Light</button>
      <button id="btn-dark" onclick="setMode('dark')">Dark</button>
    </div>
  </div>
  <main class="stage">
    <section id="panel-light" style="width:100%;display:flex;justify-content:center;">${lightHtml}</section>
    <section id="panel-dark" style="width:100%;display:flex;justify-content:center;">${darkHtml}</section>
  </main>
  <script>
    function setMode(mode) {
      document.body.className = 'mode-' + mode;
      document.getElementById('panel-light').classList.toggle('hidden', mode === 'dark');
      document.getElementById('panel-dark').classList.toggle('hidden', mode === 'light');
      for (const id of ['both', 'light', 'dark']) {
        document.getElementById('btn-' + id).classList.toggle('active', id === mode);
      }
    }
  </script>
</body>
</html>`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const exportIdx = process.argv.indexOf('--export');
  if (exportIdx !== -1 && process.argv[exportIdx + 1]) {
    const outPath = path.resolve(process.argv[exportIdx + 1]);
    const html = await buildPreviewHtml(true);
    await writeFile(outPath, html, 'utf8');
    console.log(`Wrote standalone preview HTML to ${outPath}`);
    process.exit(0);
  }

  const port = Number(process.env.PORT || 4173);
  const server = http.createServer(async (req, res) => {
    try {
      const urlPath = (req.url || '/').split('?')[0];
      if (urlPath === '/' || urlPath === '/index.html') {
        const html = await buildPreviewHtml(false);
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }
      if (urlPath.startsWith('/cards/') && urlPath.endsWith('.svg')) {
        const safeName = path.basename(urlPath);
        const svg = await readFile(path.join(CARDS_DIR, safeName), 'utf8');
        res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
        res.end(svg);
        return;
      }
      res.writeHead(404);
      res.end('Not found');
    } catch (err) {
      res.writeHead(500);
      res.end(String(err));
    }
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`Preview server running at http://127.0.0.1:${port}`);
  });
}
