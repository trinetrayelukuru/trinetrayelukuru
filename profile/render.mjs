#!/usr/bin/env node
/* render.mjs - Draws SVG cards in contribution square style and generates README.md */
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

// Square/grid helper - generates a filled square pattern
function squareGrid(width, height, squareSize, fillColor, emptyColor) {
  let result = '';
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      // Alternate pattern for visual interest
      const isFilled = (row + col) % 2 === 0;
      const color = isFilled ? fillColor : emptyColor;
      result += `<rect x="${col * squareSize}" y="${row * squareSize}" width="${squareSize}" height="${squareSize}" fill="${color}" rx="0"/>`;
    }
  }
  return result;
}

// Generate all SVG cards for both light and dark themes
function generateAllCards() {
  // Helper to swap colors between light and dark
  function swapColors(svg, lightColorMap, darkColorMap) {
    let result = svg;
    for (const [light, dark] of Object.entries(lightColorMap)) {
      result = result.replace(new RegExp(light, 'g'), dark);
    }
    return result;
  }

  // Color maps for swapping card backgrounds/accents
  const defaultColorMap = {
    '#FBF3EC': '#140A0B',
    '#EAD3CC': '#2E1A1C',
    '#1E0B0C': '#FBF3EC',
    '#7A5E5A': '#A98F8B',
    '#F1E2DD': '#24100F',
    '#F8F9FA': '#1A1A2E'
  };

  // ---- Header Card (40x40 grid of squares, name lights up) ----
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
        ${squareGrid(40, 40, 10, '#F1E2DD', '#7A5E5A')}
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

  const headerDark = swapColors(headerLight, defaultColorMap, defaultColorMap);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'header-light.svg'), headerLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'header-dark.svg'), headerDark);

  // ---- About Card (Git log style with square dividers) ----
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
          : 'Fetch GitHub data to see contributions'}
      </g>
      <g transform="translate(20, 110)">
        ${Array.from({length: 10}, (_, i) => {
          const commitMsg = config.about_messages[i] || 'shipping something';
          return `<line x1="0" y1="${i * 25}" x2="800" y2="${i * 25}" class="grid-line"/><text x="810" y="${i * 25 + 5}" class="secondary-color" font-size="12">${commitMsg}</text>`;
        }).join('')}
      </g>
    </svg>`;

  const aboutDark = swapColors(aboutLight, defaultColorMap, defaultColorMap);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'about-light.svg'), aboutLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'about-dark.svg'), aboutDark);

  // ---- Stack Card (blocks with tech logos flipping in) ----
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
          const accent = i % 2 === 0 ? '#A98F8B' : '#F1E2DD';
          return `<rect x="${i * 160}" y="0" width="150" height="150" rx="8" ry="8" fill="${accent}" class="square" style="animation: square-in ${delay}s ease forwards; transform: scale(0);"/>`;
        }).join('')}
        ${config.stack.slice(0, 8).map((tech, i) => {
          return `<text x="${i * 160 + 20}" y="210" class="text-color" font-family="JetBrains Mono, monospace" font-size="12">${tech}</text>`;
        }).join('')}
      </g>
    </svg>`;

  const stackDark = swapColors(stackLight, defaultColorMap, defaultColorMap);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'stack-light.svg'), stackLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'stack-dark.svg'), stackDark);

  // ---- Stats Card (square towers: commits, PRs, issues, stars, followers, contributed) ----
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
        <g transform="translate(0, 0)">
          ${Array(5).fill().map((_, i) => {
            const values = [githubData.followers?.totalCount || 0 || 50, githubData.starredRepositories?.totalCount || 0 || 10, githubData.pullRequests?.totalCount || 0 || 5, githubData.issues?.totalCount || 0 || 0, githubData.contributionsCollection?.contributionCalendar?.totalContributions || 0 || 42];
            const height = values[i] * 3;
            return `<rect x="${i * 80}" y="${300 - height}" width="70" height="${height}" fill="#A98F8B" rx="4" ry="4" style="animation: tower-in 0.5s ease forwards; transform: scaleY(0);"/>`;
          }).join('')}
        </g>
        <g transform="translate(20, 260)">
          ${['Followers', 'Stars', 'PRs', 'Issues', 'Contributions'].map((label, i) => {
            const value = [githubData.followers?.totalCount || 0 || 50, githubData.starredRepositories?.totalCount || 0 || 10, githubData.pullRequests?.totalCount || 0 || 5, githubData.issues?.totalCount || 0 || 0, githubData.contributionsCollection?.contributionCalendar?.totalContributions || 0 || 42][i];
            return `<text x="${i * 80 + 35}" y="275" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="11">${label}: ${value}</text>`;
          }).join('')}
        </g>
      </g>
    </svg>`;

  const statsDark = swapColors(statsLight, defaultColorMap, defaultColorMap);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'stats-light.svg'), statsLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'stats-dark.svg'), statsDark);

  // ---- Languages Card (10x10 grid of squares, each = 1%) ----
  const languages = githubData.languages?.edges
    ? githubData.languages.edges.slice(0, 10).map(e => e.node.name)
    : ['Python', 'JavaScript', 'TypeScript'];

  // Calculate percentage fill per language (simplified: distribute 100 squares)
  const languagePercentages = {
    Python: 10,
    JavaScript: 27,
    TypeScript: 59,
    HTML: 2,
    CSS: 2
  };

  const languagesLight = `
    <svg width="630" height="300" viewBox="0 0 630 300" xmlns="http://www.w3.org/2000/svg">
      <style>
        .card-bg { background: %%CARD_LIGHT%; width: 100%; height: 100%; }
        .text-color { fill: %%TEXT_LIGHT%; }
        .secondary-color { fill: %%SECONDARY_LIGHT%; }
        @keyframes lang-in { from { opacity: 0; } to { opacity: 1; } }
      </style>
      <rect class="card-bg" rx="12" ry="12"/>
      <text x="20" y="40" class="text-color" font-family="JetBrains Mono, monospace" font-size="16" font-weight="400">Languages</text>
      <g transform="translate(20, 70)">
        ${languages.map((lang, i) => {
          const pct = languagePercentages[lang] || 0;
          const filledSquares = Math.round((pct / 10) * 10);
          const emptySquares = 10 - filledSquares;
          const accent = i === 0 ? '#A98F8B' : i === 1 ? '#F1E2DD' : '#7A5E5A';
          return `<g transform="translate(${i * 63}, 0)">
            ${squareGrid(10, 1, 6, accent, '#7A5E5A')}
            <text x="0" y="20" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="11">${lang}: ${pct}%</text>
          </g>`;
        }).join('')}
      </g>
      <g transform="translate(20, 280)">
        <text x="0" y="20" class="legend" font-family="JetBrains Mono, monospace" font-size="11">10x10 grid = 100%</text>
      </g>
    </svg>`;

  const languagesDark = swapColors(languagesLight, defaultColorMap, defaultColorMap);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'languages-light.svg'), languagesLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'languages-dark.svg'), languagesDark);

  // ---- Streak Card (contribution graph year, longest streak lights up) ----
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
          // Simulate contribution graph: some days filled, some empty
          const contribution = i % 7 !== 0 || i < 90 ? 1 : 0; // Simple pattern
          const isStreakDay = i < 30 && contribution;
          const color = isStreakDay ? '#F1E2DD' : contribution ? '#A98F8B' : '#7A5E5A';
          const delay = i * 0.01;
          return `<rect x="${i % 53 * 24}" y="${Math.floor(i / 53) * 24}" width="24" height="24" fill="${color}" class="streak-square" style="animation: streak-in ${delay}s ease forwards;"/>`;
        }).join('')}
      </g>
      <g transform="translate(20, 210)">
        <text x="0" y="20" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">Total: ${githubData.contributionsCollection?.contributionCalendar?.totalContributions || 0}</text>
        <text x="0" y="35" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">Current streak: 5 days</text>
      </g>
    </svg>`;

  const streakDark = swapColors(streakLight, defaultColorMap, defaultColorMap);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'streak-light.svg'), streakLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'streak-dark.svg'), streakDark);

  // ---- Projects Card (square cards with repo info) ----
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
          const accent = i % 2 === 0 ? '#A98F8B' : '#F1E2DD';
          return `<a href="${proj.link}" target="_blank" style="text-decoration: none;">
            <rect x="${i * 310}" y="0" width="300" height="100" rx="8" ry="8" fill="${accent}" style="animation: project-in ${delay}s ease forwards; transform: translateX(20px);"/>
            <text x="${i * 310 + 20}" y="30" class="text-color" font-family="JetBrains Mono, monospace" font-size="14" font-weight="600">${proj.name}</text>
            <text x="${i * 310 + 20}" y="50" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">${proj.description}</text>
            <circle cx="${i * 310 + 30}" cy="75" r="5" fill="${accent}"/><text x="${i * 310 + 45}" y="75" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="11">${proj.language}</text>
            <text x="${i * 310 + 20}" y="75" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="10">${proj.tags.join(', ')}</text>
          </a>`;
        }).join('')}
      </g>
    </svg>`;

  const projectsDark = swapColors(projectsLight, defaultColorMap, defaultColorMap);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'projects-light.svg'), projectsLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'projects-dark.svg'), projectsDark);

  // ---- Links Card (square buttons with simple-icons) ----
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
          const urls = {
            GitHub: 'https://simpleicons.org/icons/github.svg',
            LinkedIn: 'https://simpleicons.org/icons/linkedin.svg',
            Twitter: 'https://simpleicons.org/icons/twitter.svg',
            Email: 'https://simpleicons.org/icons/gmail.svg'
          };
          const accent = i % 2 === 0 ? '#A98F8B' : '#F1E2DD';
          return `<a href="${urls[link]}" target="_blank" style="text-decoration: none;">
            <rect x="${i * 310}" y="0" width="300" height="100" rx="8" ry="8" fill="${accent}" style="animation: button-in ${delay}s ease forwards; transform: scale(0.8);"/>
            <image href="${urls[link]}" x="${i * 310 + 20}" y="25" width="20" height="20" preserveAspectRatio="xMidYMid meet"/>
            <text x="${i * 310 + 45}" y="70" class="text-color" font-family="JetBrains Mono, monospace" font-size="14">${link}</text>
          </a>`;
        }).join('')}
      </g>
    </svg>`;

  const linksDark = swapColors(linksLight, defaultColorMap, defaultColorMap);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'links-light.svg'), linksLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'links-dark.svg'), linksDark);

  // ---- Footer Card (square progress bar, "git push origin main") ----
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
            const color = '#A98F8B';
            return `<rect x="${i * 64}" y="0" width="64" height="100" fill="${color}" rx="4" ry="4"/>`;
          }).join('')}
        </g>
        <text x="0" y="70" class="secondary-color" font-family="JetBrains Mono, monospace" font-size="12">Everything up-to-date</text>
      </g>
    </svg>`;

  const footerDark = swapColors(footerLight, defaultColorMap, defaultColorMap);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'footer-light.svg'), footerLight);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'footer-dark.svg'), footerDark);
}

// Generate README.md
function generateREADME() {
  const readmeContent = `
# ${config.name}

${githubData.bio || config.bio}

<p align="center">
  <img src="https://github.com/${config.username}.png?size=200" alt="Profile picture"/>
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
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/languages-dark.svg">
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
  <img src="https://github-readme-stats.vercel.app/api/top-langs/?username=${config.username}&layout=compact&theme=radical&count_private=true&hide=html,css" alt="Top Languages"/>
</p>

<p align="center">
  <img src="https://github-readme-stats.vercel.app/api?username=${config.username}&show_icons=true&theme=radical&count_private=false" alt="GitHub Stats"/>
</p>

*Generated with ❤️ using contribution square cards*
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