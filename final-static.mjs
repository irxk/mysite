import fs from 'node:fs';
import path from 'node:path';
const root = 'C:/Users/pirik/Downloads/rua';
const langs = ['ja','en','zh','ru','ar','es'];
const rows = [];
for (const lang of langs) {
  const f = path.join(root, lang, 'faves.html');
  const s = fs.readFileSync(f,'utf8');
  const names=[...s.matchAll(/<article class="tool-card fave-card"[\s\S]*?<h3>([\s\S]*?)<\/h3>/g)].map(m=>m[1].trim());
  const urls=[...s.matchAll(/class="fave-link" href="([^"]+)"/g)].map(m=>m[1]);
  rows.push({ lang, cards: names.length, uniqueNames: new Set(names).size, uniqueUrls: new Set(urls).size, arrows: (s.match(/↗/g)||[]).length });
}
console.table(rows);
