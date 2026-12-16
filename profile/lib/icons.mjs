import * as si from 'simple-icons';

const SIMPLE_ICON_MAP = {
  python: 'siPython',
  java: 'siOpenjdk',
  'c++': 'siCplusplus',
  cpp: 'siCplusplus',
  c: 'siC',
  javascript: 'siJavascript',
  typescript: 'siTypescript',
  html: 'siHtml5',
  css: 'siCss',
  react: 'siReact',
  'node.js': 'siNodedotjs',
  nodejs: 'siNodedotjs',
  express: 'siExpress',
  mongodb: 'siMongodb',
  'hugging face': 'siHuggingface',
  huggingface: 'siHuggingface',
  langgraph: 'siLangchain',
  langchain: 'siLangchain',
  crewai: 'siCrewai',
  git: 'siGit',
  github: 'siGithub',
  linux: 'siLinux',
  ubuntu: 'siUbuntu',
  vercel: 'siVercel',
  figma: 'siFigma',
  arduino: 'siArduino',
  postman: 'siPostman',
  docker: 'siDocker',
  instagram: 'siInstagram',
  gmail: 'siGmail',
  email: 'siGmail',
};

const CUSTOM_LINE_ICONS = {
  openai: `
    <g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="9"/>
      <path d="M12 3v9l7.8 4.5M12 12L4.2 16.5M12 12l4.5-7.8M12 12l-4.5-7.8M12 12v9"/>
    </g>
  `,
  linkedin: `
    <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="3"/>
      <path d="M8 11v5M8 8v.01M12 16v-5M12 13a2.5 2.5 0 0 1 5 0v3"/>
    </g>
  `,
  default: `
    <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="4" y="4" width="7" height="7" rx="1"/>
      <rect x="13" y="4" width="7" height="7" rx="1"/>
      <rect x="4" y="13" width="7" height="7" rx="1"/>
      <rect x="13" y="13" width="7" height="7" rx="1"/>
    </g>
  `,
};

/**
 * Returns an SVG inner snippet scaled into a 24x24 viewBox for a given tool or link name.
 */
export function renderIconSvg(name, color, size = 28) {
  const key = String(name || '').trim().toLowerCase();
  const exportName = SIMPLE_ICON_MAP[key];
  const icon = exportName ? si[exportName] : null;

  if (icon && icon.path) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" xmlns="http://www.w3.org/2000/svg"><path d="${icon.path}"/></svg>`;
  }

  const custom = CUSTOM_LINE_ICONS[key] ?? CUSTOM_LINE_ICONS.default;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" color="${color}" xmlns="http://www.w3.org/2000/svg">${custom}</svg>`;
}
