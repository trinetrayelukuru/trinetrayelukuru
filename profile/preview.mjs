#!/usr/bin/env node
/**
 * preview.mjs - Local preview server showing light & dark cards at GitHub README width (896px).
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const PORT = Number(process.env.PORT || 4321);
const CARDS_DIR = path.resolve('profile/cards');
const CONFIG = JSON.parse(fs.readFileSync(path.resolve('profile/config.json'), 'utf8'));

function buildHtml() {
  const projects = CONFIG.projects || [];
  const links = (CONFIG.links || []).slice(0, 4);

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    projectRows.push(projects.slice(i, i + 2));
  }

  const section = (mode) => `
    <section class="theme-panel ${mode}">
      <h2>${mode === 'light' ? 'Light Mode' : 'Dark Mode'} (GitHub README width: 896px)</h2>
      <div class="readme-box">
        <div class="row"><img src="/cards/header-${mode}.svg" alt="Header" class="w100"/></div>
        <div class="row"><img src="/cards/about-${mode}.svg" alt="About" class="w100"/></div>
        <div class="row"><img src="/cards/stack-${mode}.svg" alt="Stack" class="w100"/></div>
        <div class="row pair">
          <img src="/cards/stats-${mode}.svg" alt="Stats" class="w49"/>
          <img src="/cards/languages-${mode}.svg" alt="Languages" class="w49"/>
        </div>
        <div class="row"><img src="/cards/streak-${mode}.svg" alt="Streak" class="w100"/></div>
        <div class="row"><img src="/cards/projects-heading-${mode}.svg" alt="Projects heading" class="w100"/></div>
        ${projectRows
          .map(
            (pair, rowIdx) => `
        <div class="row pair">
          ${pair
            .map((p, offset) => {
              const idx = rowIdx * 2 + offset;
              return `<a href="${p.link}" target="_blank" rel="noreferrer" class="w49"><img src="/cards/project-${idx}-${mode}.svg" alt="${p.name}" class="w100"/></a>`;
            })
            .join('')}
        </div>`,
          )
          .join('')}
        <div class="row links-row">
          ${links.map((l, i) => `<a href="${l.url}" target="_blank" rel="noreferrer" class="w23"><img src="/cards/link-${i}-${mode}.svg" alt="${l.name}" class="w100"/></a>`).join('')}
        </div>
        <div class="row"><img src="/cards/footer-${mode}.svg" alt="Footer" class="w100"/></div>
      </div>
    </section>
  `;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>${CONFIG.fullName} — GitHub Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #1c1917; color: #f5f5f4; padding: 24px; }
    h1 { text-align: center; margin: 0 0 24px; font-size: 20px; font-weight: 600; }
    .theme-panel { max-width: 944px; margin: 0 auto 36px; border-radius: 14px; padding: 24px; }
    .theme-panel.light { background: #ffffff; color: #1f2328; border: 1px solid #d0d7de; }
    .theme-panel.dark { background: #0d1117; color: #e6edf3; border: 1px solid #30363d; }
    .theme-panel h2 { margin: 0 0 16px; font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.75; }
    .readme-box { width: 100%; max-width: 896px; margin: 0 auto; }
    .row { margin-bottom: 12px; text-align: center; }
    .pair { display: flex; justify-content: space-between; gap: 2%; }
    .links-row { display: flex; justify-content: space-between; gap: 2%; }
    .w100 { width: 100%; display: block; }
    .w49 { width: 49%; display: block; }
    .w23 { width: 23.5%; display: block; }
    img { height: auto; display: block; }
  </style>
</head>
<body>
  <h1>GitHub Profile README Preview — @${CONFIG.username}</h1>
  ${section('light')}
  ${section('dark')}
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/' || urlPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buildHtml());
    return;
  }

  if (urlPath.startsWith('/cards/') && urlPath.endsWith('.svg')) {
    const file = path.basename(urlPath);
    const full = path.join(CARDS_DIR, file);
    if (fs.existsSync(full)) {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
      fs.createReadStream(full).pipe(res);
      return;
    }
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}`);
});
