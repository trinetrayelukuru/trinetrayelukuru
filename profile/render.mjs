#!/usr/bin/env node
/* render.mjs - Draws SVG cards and generates README.md */
import fs from 'fs';
import path from 'path';

const CONFIG_PATH = path.resolve('profile/config.json');
const GITHUB_DATA_PATH = path.resolve('profile/data/github.json');
const OUTPUT_DIR = path.resolve('profile/cards');
const README_PATH = path.resolve('README.md');

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
const githubData = JSON.parse(fs.readFileSync(GITHUB_DATA_PATH, 'utf8'));

const colors = config.colors;
const lightColors = colors.light;
const darkColors = colors.dark;

// Create output directory
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Get current theme preference
function getTheme() {
  const prefersDark = typeof window !== 'undefined'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false;
  return prefersDark ? 'dark' : 'light';
}

// Generate all SVG cards for both light and dark themes
function generateAllCards() {
  const theme = getTheme();
  const isDark = theme === 'dark';

  // Helper to swap colors between light and dark
  function swapColors(svg, lightColorMap, darkColorMap) {
    let result = svg;
    for (const [light, dark] of Object.entries(lightColorMap)) {
      result = result.replace(new RegExp(light, 'g'), dark);
    }
    return result;
  }

  // Color maps for swapping
  const headerColors = {
    '#FBF3EC': '#140A0B',
    '#1E0B0C': '#FBF3EC',
    '#7A5E5A': '#A98F8B',
    '#F1E2DD': '#24100F'
  };

  const aboutColors = {
    '#FBF3EC': '#140A0B',
    '#1E0B0C': '#FBF3EC',
    '#7A5E5A': '#A98F8B',
    '#EAD3CC': '#2E1A1C'
  };

  const stackColors = {
    '#FBF3EC': '#140A0B',
    '#1E0B0C': '#FBF3EC',
    '#7A5E5A': '#A98F8B',
    '#F1E2DD': '#24100F'
  };

  const statsColors = {
    '#FBF3EC': '#140A0B',
    '#1E0B0C': '#FBF3EC',
    '#7A5E5A': '#A98F8B',
    '#F1E2DD': '#24100F'
  };

  const languagesColors = {
    '#FBF3EC': '#140A0B',
    '#1E0B0C': '#FBF3EC',
    '#7A5E5A': '#A98F8B',
    '#F1E2DD': '#24100F'
  };

  const streakColors = {
    '#FBF3EC': '#140A0B',
    '#1E0B0C': '#FBF3EC',
    '#7A5E5A': '#A98F8B',
    '#F1E2DD': '#24100F'
  };

  const projectsColors = {
    '#FBF3EC': '#140A0B',
    '#1E0B0C': '#FBF3EC',
    '#7A5E5A': '#A98F8B',
    '#f8f9fa': '#1a1a2e',
    '#F1E2DD': '#24100F'
  };

  const linksColors = {
    '#FBF3EC': '#140A0B',
    '#1E0B0C': '#FBF3EC',
    '#7A5E5A': '#A98F8B',
    '#F1E2DD': '#24100F'
  };

  const footerColors = {
    '#FBF3EC': '#140A0B',
    '#1E0B0C': '#FBF3EC',
    '#7A5E5A': '#A98F8B'
  };

  // Header card
  const headerLight = `
    <svg width="1280" height="420" viewBox="0 0 1280 420" xmlns="http://www.w3.org/2000/svg">
      <style>
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,400;0,700;1,400;1,700&display=swap');
        .card-bg { background: %%CARD_LIGHT%; width: 100%; height: 100%; }
        .text-color { fill: %%TEXT_LIGHT%; }
        .secondary-color { fill: %%SECONDARY_LIGHT%; }
        @keyframes build { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
        .build-animation { animation: build 1.5s ease-out; }
      </style>
      <rect class="card-bg" rx="20" ry="20"/>
      <g transform="translate(40, 40)">
        ${Array(40).fill().map((_, i) => {
          const row = Math.floor(i / 40);
          const col = i % 40;
          const shade = Math.floor((i / 40) * 7 / 40) * 7;
          const shadeColor = isDark
            ? `rgba(20, 10, 11, ${0.1 + shade * 0.02})`
            : `rgba(251, 243, 236, ${0.1 + shade * 0.02})`;
          return `<rect x="${col * 10}" y="${row * 10}" width="10" height="10" fill="${shadeColor}" rx="2"/>`;
        }).join('')}
      </g>
      <g transform="translate(800, 200)">
        ${Array(35).fill().map((_, i) => {
          const shouldLight = i < 20;
          const color = shouldLight ? '#F1E2DD' : '#7A5E5A';
          return `<rect x="${i * 6}" y="0" width="6" height="5" fill="${color}" rx="0"/>`;
        }).join('')}
      </g>
      <g transform="translate(40, 340)">
        <text x="0" y="20" class="text-color" font-family="JetBrains Mono, monospace" font-size="18" font-weight="400">${config.role}</text>
        <text x="0" y="40" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="14" font-weight="400">${config.location}</text>
      </g>
    </svg>`;

  const headerDark = swapColors(headerLight, headerColors, headerColors);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'header-light.svg'), headerLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'header-dark.svg'), headerDark);

  // About card
  const aboutLight = `
    <svg width="1280" height="250" viewBox="0 0 1280 250" xmlns="http://www.w3.org/2000/svg">
      <style>
        .card-bg { background: %%CARD_LIGHT%; width: 100%; height: 100%; }
        .text-color { fill: %%TEXT_LIGHT%; }
        .secondary-color { fill: %%SECONDARY_LIGHT%; }
        .grid-line { stroke: %%GRID_LIGHT%; stroke-width: 1; }
        @keyframes card-build { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      </style>
      <rect class="card-bg" rx="12" ry="12"/>
      <text x="20" y="40" class="text-color" font-family="JetBrains Mono, monospace" font-size="16" font-weight="400">About</text>
      <g transform="translate(20, 80)">
        ${githubData.contributionsCollection
          ? `${githubData.contributionsCollection.contributionCalendar.totalContributions} total contributions`
          : 'Fetch GitHub data to see contributions'}</g>
      <g transform="translate(20, 110)">
        ${Array.from({length: 10}, (_, i) => {
          const commitMsg = config.about_messages[i] || 'shipping something';
          return `<line x1="0" y1="${i * 25}" x2="800" y2="${i * 25}" class="grid-line"/><text x="810" y="${i * 25 + 5}" class="secondary-color" font-size="12">${commitMsg}</text>`;
        }).join('')}
      </g>
    </svg>`;

  const aboutDark = swapColors(aboutLight, aboutColors, aboutColors);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'about-light.svg'), aboutLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'about-dark.svg'), aboutDark);

  // Stack card
  const stackLight = `
    <svg width="1280" height="250" viewBox="0 0 1280 250" xmlns="http://www.w3.org/2000/svg">
      <style>
        .card-bg { background: %%CARD_LIGHT%; width: 100%; height: 100%; }
        .text-color { fill: %%TEXT_LIGHT%; }
        .secondary-color { fill: %%SECONDARY_LIGHT%; }
        @keyframes square-in { from { opacity: 0; transform: scale(0); } to { opacity: 1; transform: scale(1); } }
      </style>
      <rect class="card-bg" rx="12" ry="12"/>
      <text x="20" y="40" class="text-color" font-family="JetBrains Mono, monospace" font-size="16" font-weight="400">Stack</text>
      <g transform="translate(20, 80)">
        ${config.stack.slice(0, 8).map((tech, i) => {
          const delay = i * 0.2;
          return `<rect x="${i * 160}" y="0" width="150" height="150" rx="8" ry="8" fill="%%ACCENT_LIGHT%" class="square" style="animation: square-in ${delay}s ease forwards; transform: scale(0);"/>`;
        }).join('')}
        ${config.stack.slice(0, 8).map((tech, i) => {
          return `<text x="${i * 160 + 20}" y="210" class="text-color" font-family="JetBrains Mono, monospace" font-size="12">${tech}</text>`
        }).join('')}
      </g>
    </svg>`;

  const stackDark = swapColors(stackLight, stackColors, stackColors);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'stack-light.svg'), stackLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'stack-dark.svg'), stackDark);

  // Stats card
  const statsLight = `
    <svg width="630" height="300" viewBox="0 0 630 300" xmlns="http://www.w3.org/2000/svg">
      <style>
        .card-bg { background: %%CARD_LIGHT%; width: 100%; height: 100%; }
        .text-color { fill: %%TEXT_LIGHT%; }
        .secondary-color { fill: %%SECONDARY_LIGHT%; }
        @keyframes tower-in { from { opacity: 0; transform: scaleY(0); } to { opacity: 1; transform: scaleY(1); } }
      </style>
      <rect class="card-bg" rx="12" ry="12"/>
      <text x="20" y="40" class="text-color" font-family="JetBrains Mono, monospace" font-size="16" font-weight="400">Stats</text>
      <g transform="translate(20, 70)">
        <rect x="0" y="0" width="80" height="${githubData.pullRequests?.totalCount || 0 || 5}*" fill="%%ACCENT_LIGHT%" class="log-scale"/><text x="45" y="15" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">PRs</text></rect>
        <rect x="0" y="30" width="80" height="${githubData.starredRepositories?.totalCount || 0 || 10}**" fill="%%ACCENT_LIGHT%" class="log-scale"/><text x="45" y="45" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">Stars</text></rect>
        <rect x="0" y="60" width="80" height="${githubData.followers?.totalCount || 0 || 50}***" fill="%%ACCENT_LIGHT%" class="log-scale"/><text x="45" y="75" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">Followers</text></rect>
      </g>
    </svg>`;

  const statsDark = swapColors(statsLight, statsColors, statsColors);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'stats-light.svg'), statsLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'stats-dark.svg'), statsDark);

  // Languages card
  const languages = githubData.languages?.edges
    ? githubData.languages.edges.slice(0, 10).map(e => e.node.name)
    : ['Python', 'JavaScript', 'TypeScript'];

  const languagesLight = `
    <svg width="630" height="300" viewBox="0 0 630 300" xmlns="http://www.w3.org/2000/svg">
      <style>
        .card-bg { background: %%CARD_LIGHT%; width: 100%; height: 100%; }
        .text-color { fill: %%TEXT_LIGHT%; }
        .secondary-color { fill: %%SECONDARY_LIGHT%; }
        @keyframes lang-in { from { opacity: 0; width: 0; } to { opacity: 1; width: 10%; } }
      </style>
      <rect class="card-bg" rx="12" ry="12"/>
      <text x="20" y="40" class="text-color" font-family="JetBrains Mono, monospace" font-size="16" font-weight="400">Languages</text>
      <g transform="translate(20, 70)">
        ${languages.map((lang, i) => {
          const delay = i * 0.1;
          return `<rect x="0" y="${i * 28}" width="63" height="25" fill="%%ACCENT_LIGHT%" class="lang-square" style="animation: lang-in ${delay}s ease forwards; width: 0;"/><text x="70" y="${i * 28 + 16}" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="11">${lang}</text>`;
        }).join('')}
      </g>
      <g transform="translate(20, 280)">
        <text x="0" y="20" class="legend" font-family="JetBrains Mono, monospace" font-size="11">10x10 grid = 100%</text>
      </g>
    </svg>`;

  const languagesDark = swapColors(languagesLight, languagesColors, languagesColors);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'languages-light.svg'), languagesLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'languages-dark.svg'), languagesDark);

  // Streak card
  const streakLight = `
    <svg width="1280" height="250" viewBox="0 0 1280 250" xmlns="http://www.w3.org/2000/svg">
      <style>
        .card-bg { background: %%CARD_LIGHT%; width: 100%; height: 100%; }
        .text-color { fill: %%TEXT_LIGHT%; }
        .secondary-color { fill: %%SECONDARY_LIGHT%; }
        @keyframes streak-in { from { opacity: 0; transform: scaleX(0); } to { opacity: 1; transform: scaleX(1); } }
      </style>
      <rect class="card-bg" rx="12" ry="12"/>
      <text x="20" y="40" class="text-color" font-family="JetBrains Mono, monospace" font-size="16" font-weight="400">Streak</text>
      <g transform="translate(20, 70)">
        ${Array.from({length: 365}).map((_, i) => {
          const isStreakDay = i < 30;
          const color = isStreakDay ? '#F1E2DD' : '#7A5E5A';
          const delay = i * 0.01;
          return `<rect x="${i % 53 * 24}" y="${Math.floor(i / 53) * 24}" width="24" height="24" fill="${color}" class="streak-square" style="animation: streak-in ${delay}s ease forwards; transform: scaleX(0);"/>`;
        }).join('')}
      </g>
      <g transform="translate(20, 210)">
        <text x="0" y="20" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">Total: ${githubData.contributionsCollection?.contributionCalendar?.totalContributions || 0}</text>
        <text x="0" y="35" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">Current streak: 5 days</text>
      </g>
    </svg>`;

  const streakDark = swapColors(streakLight, streakColors, streakColors);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'streak-light.svg'), streakLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'streak-dark.svg'), streakDark);

  // Projects card
  const projectsLight = `
    <svg width="1280" height="400" viewBox="0 0 1280 400" xmlns="http://www.w3.org/2000/svg">
      <style>
        .card-bg { background: %%CARD_LIGHT%; width: 100%; height: 100%; }
        .text-color { fill: %%TEXT_LIGHT%; }
        .secondary-color { fill: %%SECONDARY_LIGHT%; }
        @keyframes project-in { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
      </style>
      <rect class="card-bg" rx="12" ry="12"/>
      <text x="20" y="40" class="text-color" font-family="JetBrains Mono, monospace" font-size="16" font-weight="400">Projects</text>
      <g transform="translate(20, 70)">
        ${config.projects.slice(0, 4).map((proj, i) => {
          const delay = i * 0.15;
          return `<a href="${proj.link}" target="_blank" style="text-decoration: none;">
            <rect x="${i * 310}" y="0" width="300" height="100" rx="8" ry="8" fill="%%BG_LIGHT%" style="animation: project-in ${delay}s ease forwards; transform: translateX(20px);"/>
            <text x="${i * 310 + 20}" y="30" class="text-color" font-family="JetBrains Mono, monospace" font-size="14" font-weight="600">${proj.name}</text>
            <text x="${i * 310 + 20}" y="50" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">${proj.description}</text>
            <circle cx="${i * 310 + 30}" cy="75" r="5" fill="%%ACCENT_LIGHT__"/><text x="${i * 310 + 45}" y="75" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="11">${proj.language}</text>
            <text x="${i * 310 + 20}" y="75" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="10">${proj.tags.join(', ')}</text>
          </a>`;
        }).join('')}
      </g>
    </svg>`;

  const projectsDark = swapColors(projectsLight, projectsColors, projectsColors);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'projects-light.svg'), projectsLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'projects-dark.svg'), projectsDark);

  // Links card
  const linksLight = `
    <svg width="1280" height="200" viewBox="0 0 1280 200" xmlns="http://www.w3.org/2000/svg">
      <style>
        .card-bg { background: %%CARD_LIGHT%; width: 100%; height: 100%; }
        .text-color { fill: %%TEXT_LIGHT%; }
        @keyframes button-in { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: scale(1); } }
      </style>
      <rect class="card-bg" rx="12" ry="12"/>
      <text x="20" y="40" class="text-color" font-family="JetBrains Mono, monospace" font-size="16" font-weight="400">Links</text>
      <g transform="translate(20, 70)">
        ${['GitHub', 'LinkedIn', 'Twitter', 'Email'].map((link, i) => {
          const delay = i * 0.15;
          const altText = link.toLowerCase();
          const urls = {
            GitHub: 'https://simpleicons.org/icons/github.svg',
            LinkedIn: 'https://simpleicons.org/icons/linkedin.svg',
            Twitter: 'https://simpleicons.org/icons/twitter.svg',
            Email: 'https://simpleicons.org/icons/gmail.svg'
          };
          return `<a href="${urls[link]}" target="_blank" style="text-decoration: none;">
            <rect x="${i * 310}" y="0" width="300" height="100" rx="8" ry="8" fill="%%ACCENT_LIGHT%" style="animation: button-in ${delay}s ease forwards; transform: scale(0.8);"/>
            <image href="${urls[link]}" x="${i * 310 + 20}" y="25" width="20" height="20" preserveAspectRatio="xMidYMid meet"/>
            <text x="${i * 310 + 45}" y="70" class="text-color" font-family="JetBrains Mono, monospace" font-size="14">${link}</text>
          </a>`;
        }).join('')}
      </g>
    </svg>`;

  const linksDark = swapColors(linksLight, linksColors, linksColors);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'links-light.svg'), linksLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'links-dark.svg'), linksDark);

  // Footer card
  const footerLight = `
    <svg width="1280" height="100" viewBox="0 0 1280 100" xmlns="http://www.w3.org/2000/svg">
      <style>
        .card-bg { background: %%CARD_LIGHT%; width: 100%; height: 100%; }
        .text-color { fill: %%TEXT_LIGHT%; }
        .secondary-color { fill: %%SECONDARY_LIGHT%; }
      </style>
      <rect class="card-bg" rx="12" ry="12"/>
      <g transform="translate(20, 40)">
        <text x="0" y="20" class="text-color" font-family="JetBrains Mono, monospace" font-size="14" font-weight="400">git push origin main</text>
        <g transform="translate(150, 0)">
          ${Array(20).fill().map((_, i) => {
            const shade = Math.floor(i / 20) * 7;
            const color = isDark
              ? `rgba(20, 10, 11, ${0.1 + shade * 0.02})`
              : `rgba(251, 243, 236, ${0.1 + shade * 0.02})`;
            return `<rect x="${i * 64}" y="0" width="64" height="100" fill="${color}" rx="4" ry="4"/>`;
          }).join('')}
        </g>
        <text x="0" y="70" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">Everything up-to-date</text>
      </g>
    </svg>`;

  const footerDark = swapColors(footerLight, footerColors, footerColors);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'footer-light.svg'), footerLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'footer-dark.svg'), footerDark);
}

// Generate README.md
function generateREADME() {
  const readmeContent = `
# ${config.name}

${githubData.bio || config.bio}

<p align="center">
  <img src="https://github.com/${config.username}.png?size=200" alt="Profile picture" />
</p>

<!-- Generated SVG Cards -->
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/header-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/header-light.svg">
    <img src="profile/cards/header-light.svg" alt="Header card" style="width:100%; max-width:1280px;">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/about-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/about-light.svg">
    <img src="profile/cards/about-light.svg" alt="About card" style="width:100%; max-width:1280px;">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/stack-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/stack-light.svg">
    <img src="profile/cards/stack-light.svg" alt="Stack card" style="width:100%; max-width:1280px;">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/stats-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/stats-light.svg">
    <img src="profile/cards/stats-light.svg" alt="Stats card" style="width:50%; display:inline-block;">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/card/languages-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/languages-light.svg">
    <img src="profile/cards/languages-light.svg" alt="Languages card" style="width:50%; display:inline-block;">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/streak-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/streak-light.svg">
    <img src="profile/cards/streak-light.svg" alt="Streak card" style="width:100%; max-width:1280px;">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/projects-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/projects-light.svg">
    <img src="profile/cards/projects-light.svg" alt="Projects card" style="width:100%; max-width:1280px;">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/links-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/links-light.svg">
    <img src="profile/cards/links-light.svg" alt="Links card" style="width:100%; max-width:1280px;">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/footer-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/footer-light.svg">
    <img src="profile/cards/footer-light.svg" alt="Footer card" style="width:100%; max-width:1280px;">
  </picture>
</p>

<!-- GitHub Stats -->
<p align="center">
  <img src="https://github-readme-stats.vercel.app/api/top-langs/?username=${config.username}&layout=compact&theme=radical&count_private=true&hide=html,css" alt="Top Languages" />
</p>

<p align="center">
  <img src="https://github-readme-stats.vercel.app/api?username=${config.username}&show_icons=true&theme=radical&count_private=false" alt="GitHub Stats" />
</p>

*Generated with ❤️ using animated SVG cards*
  `;

  const readmeDir = path.dirname(README_PATH);
  if (!fs.existsSync(readmeDir)) {
    fs.mkdirSync(readmeDir, { recursive: true });
  }
  fs.writeFileSync(README_PATH, readmeContent.trim());
  console.log('✅ README.md generated successfully');
}

generateAllCards();
generateREADME();