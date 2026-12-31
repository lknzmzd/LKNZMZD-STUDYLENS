import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sky } from './sky.mjs';
import { zip } from './archive.mjs';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const read = (path) => fs.readFileSync(path, 'utf8');
const put = (path, text) => fs.writeFileSync(path, text);
const version = JSON.parse(read('extension/manifest.json')).version;
const prefix = 'LKNZMZD-StudyLens-' + version;
const chrome = 'release/chrome';
const clean = (path) => fs.rmSync(path, { recursive: true, force: true });
clean('dist');
clean('release');
for (const folder of ['dist/downloads', chrome]) fs.mkdirSync(folder, { recursive: true });
const publicFiles = [
  'bridge.js',
  'webpage.css',
  'webpage.js',
  'links.js',
  'icons.js',
  'panel.css',
  'panel.js',
  'core.js',
  'learnflow.js',
  'fonts',
  'icons',
];
for (const name of [...publicFiles, 'panel.html', 'manifest.json', 'worker.js', 'webpage.html']) {
  fs.cpSync('extension/' + name, chrome + '/' + name, { recursive: true });
}
let site = process.env.STUDYLENS_ORIGIN || '';
if (!site && process.env.CF_PAGES_URL && process.env.CF_PAGES_BRANCH === 'main') {
  const host = new URL(process.env.CF_PAGES_URL).hostname;
  if (/^(?:[a-z0-9-]+\.)+[a-z0-9-]+\.pages\.dev$/.test(host) || /^[a-z0-9-]+\.pages\.dev$/.test(host))
    site = 'https://' + host.split('.').slice(-3).join('.');
}
if (site) {
  const u = new URL(site);
  if (
    u.protocol !== 'https:' ||
    u.port ||
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    u.pathname !== '/'
  )
    throw Error('Use an HTTPS site origin without a path.');
  put(chrome + '/links.js', 'export const online=' + JSON.stringify(u.origin + '/') + ';\n');
}
const article = read('demo/reader.html').replace('<!-- sky -->', () =>
  sky().replace('style="mix-blend-mode:screen"', 'class="grain"')
);
const page = read('extension/panel.html')
  .replace('<!-- reader -->', () => article)
  .replace(
    '<title>StudyLens · LKNZMZD</title>',
    '<title>Practice reader · StudyLens</title><meta name="referrer" content="no-referrer">'
  )
  .replace('href="panel.css">', 'href="panel.css"><link rel="stylesheet" href="reader.css">');
put(chrome + '/practice.html', page.replaceAll('href="index.html"', 'href="webpage.html"'));
put(chrome + '/reader.css', read('demo/reader.css') + '\n.grain{mix-blend-mode:screen}\n');
put('dist/practice.html', page);
put('dist/index.html', lknzmzdPublicSeo(read('extension/webpage.html')));
put('dist/sitemap.xml', "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n  <url><loc>https://studylens.lknzmzd.com/</loc></url>\n</urlset>\n");
for (const name of [...publicFiles, 'reader.css'])
  fs.cpSync(chrome + '/' + name, 'dist/' + name, { recursive: true });
for (const name of ['_headers', '404.html', 'robots.txt']) fs.copyFileSync('site/' + name, 'dist/' + name);
const upload = zip(chrome);
put('dist/downloads/StudyLens-Chrome.zip', upload);
put('release/' + prefix + '-Chrome.zip', upload);
put('release/' + prefix + '-Cloudflare.zip', zip('dist'));
console.log('StudyLens ' + version + ' built into dist/ and release/.');


// Public homepage metadata; never applied to demo, private, or workspace routes.
function lknzmzdPublicSeo(html) {
  const head = html.split(/<\/head>/i)[0];
  const tags = [["name","author","Ilkin Azimzade"],["name","description","Make study cards and practice questions from text you select online. A LKNZMZD project by Ilkin Azimzade."],["property","og:type","website"],["property","og:site_name","LKNZMZD"],["property","og:title","LKNZMZD StudyLens"],["property","og:description","Make study cards and practice questions from text you select online. A LKNZMZD project by Ilkin Azimzade."],["property","og:url","https://studylens.lknzmzd.com/"],["name","twitter:card","summary"],["name","twitter:title","LKNZMZD StudyLens"],["name","twitter:description","Make study cards and practice questions from text you select online. A LKNZMZD project by Ilkin Azimzade."]];
  const additions = tags.filter(([key, name]) => !new RegExp('\\b' + key + '\\s*=\\s*["\\\']' + name + '["\\\']', 'i').test(head)).map(([key, name, value]) => '<meta ' + key + '="' + name + '" content="' + value + '">');
  if (!/\brel\s*=\s*["']canonical["']/i.test(head)) additions.push("<link rel=\"canonical\" href=\"https://studylens.lknzmzd.com/\">");
  return html.replace(/<\/head>/i, () => additions.join('\n') + '\n</head>');
}
