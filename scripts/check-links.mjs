import fs from 'node:fs';
import path from 'node:path';

const gamesDir = 'src/content/games';
if (!fs.existsSync(gamesDir)) process.exit(0);

const files = fs.readdirSync(gamesDir).filter((f) => f.endsWith('.mdx') || f.endsWith('.md'));
const broken = [];

for (const file of files) {
  const content = fs.readFileSync(path.join(gamesDir, file), 'utf8');
  const match = content.match(/playUrl:\s*["']([^"']+)["']/);
  if (!match) continue;
  const url = match[1];
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    if (res.status >= 400 && res.status !== 403 && res.status !== 405) {
      broken.push(`${file}: ${url} (HTTP ${res.status})`);
    } else {
      console.log(`OK (${res.status}): ${file} -> ${url}`);
    }
  } catch (err) {
    broken.push(`${file}: ${url} (${err.message})`);
  }
}

if (broken.length > 0) {
  console.error('Broken game URLs detected:\n' + broken.join('\n'));
  process.exit(1);
}
