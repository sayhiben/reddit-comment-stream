import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url)));
const base = 'https://raw.githubusercontent.com/sayhiben/reddit-comment-stream/main/dist/';
const variants = [
  ['reddit-comment-stream', 'Reddit Comment Stream', ['reddit.com', 'www.reddit.com', 'old.reddit.com', 'new.reddit.com', 'sh.reddit.com', 'np.reddit.com', 'm.reddit.com']],
  ['reddit-comment-stream-old', 'Reddit Comment Stream — Old Reddit', ['old.reddit.com', 'np.reddit.com']],
  ['reddit-comment-stream-new', 'Reddit Comment Stream — New Reddit', ['reddit.com', 'www.reddit.com', 'new.reddit.com', 'sh.reddit.com', 'm.reddit.com']],
];
await mkdir(new URL('../dist/', import.meta.url), { recursive: true });
const scripts = variants.map(([file, name, hosts]) => ({
  file, name, hosts, version, entry: 'app.js',
  description: 'Read all available Reddit comments newest first in a lightweight reader with threaded context.',
}));
scripts.push({
  file: 'old-reddit-mobile', name: 'Old Reddit Mobile Layout', hosts: ['old.reddit.com'],
  version: '1.0.0', entry: 'old-reddit-mobile.js',
  description: 'Toggle a phone-friendly layout on old Reddit, including subreddit comment feeds.',
});
for (const { file, name, hosts, version, entry, description } of scripts) {
  const metadata = [
    '// ==UserScript==',
    `// @name         ${name}`,
    '// @namespace    https://github.com/sayhiben/reddit-comment-stream',
    `// @version      ${version}`,
    `// @description  ${description}`,
    '// @author       sayhiben',
    '// @license      MIT',
    '// @homepageURL  https://github.com/sayhiben/reddit-comment-stream',
    '// @supportURL   https://github.com/sayhiben/reddit-comment-stream/issues',
    `// @updateURL    ${base}${file}.meta.js`,
    `// @downloadURL  ${base}${file}.user.js`,
    ...hosts.map(host => `// @match        https://${host}/*`),
    '// @grant        none',
    '// @inject-into  content',
    '// @run-at       document-end',
    '// @noframes',
    '// ==/UserScript==',
  ].join('\n');
  const output = await build({
    entryPoints: [fileURLToPath(new URL(`../src/${entry}`, import.meta.url))],
    bundle: true, format: 'iife', target: ['chrome100', 'firefox102', 'safari15.4'],
    write: false, legalComments: 'none', charset: 'utf8',
    loader: { '.css': 'text' },
  });
  await writeFile(new URL(`../dist/${file}.user.js`, import.meta.url), `${metadata}\n\n${output.outputFiles[0].text}`);
  await writeFile(new URL(`../dist/${file}.meta.js`, import.meta.url), `${metadata}\n`);
}
console.log(`Built ${scripts.length} standalone userscripts.`);
