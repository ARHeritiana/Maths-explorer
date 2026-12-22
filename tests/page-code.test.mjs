// Phones with costly data: the code the first screen downloads stays small. Each page imports its own code in app.js
// (LOADERS); a static import that pulls a heavy module back into the shell fails here.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

function closure(entry) {
  const seen = new Set(), queue = [new URL('../site/js/' + entry, import.meta.url)];
  while (queue.length) {
    const url = queue.pop();
    if (seen.has(url.href) || !existsSync(url)) continue;
    seen.add(url.href);
    const source = readFileSync(url, 'utf8');
    for (const m of source.matchAll(/^\s*(?:import|export)\b[^;()]*?(?:from\s*)?["'](\.[^"']+)["']/gm)) queue.push(new URL(m[1].split('?')[0], url));
  }
  return [...seen].map(href => new URL(href));
}

test('the shell of app.js stays under 300 kB compressed and carries no page of its own', () => {
  const files = closure('app.js');
  const bytes = files.reduce((sum, url) => sum + gzipSync(readFileSync(url)).length, 0);
  assert.ok(bytes < 300 * 1024, `shell is ${Math.round(bytes / 1024)} kB compressed`);
  const names = files.map(url => url.pathname.split('/site/js/')[1]);
  for (const heavy of ['content.js', 'resource-library.js', 'discovery.js', 'reading.js', 'lab/registry.js', 'challenges/registry.js'])
    assert.ok(!names.includes(heavy), `${heavy} is imported statically by the shell`);
});

test('every group a page needs has a loader', () => {
  const app = readFileSync(new URL('../site/js/app.js', import.meta.url), 'utf8');
  const loaders = app.slice(app.indexOf('const LOADERS = {'), app.indexOf('function needs('));
  const needs = app.slice(app.indexOf('function needs('), app.indexOf('const loaded = new Set()'));
  const wanted = [...needs.matchAll(/return ([^;]*\[[^;]*);/g)].flatMap(m => [...m[1].matchAll(/"(\w+)"/g)].map(x => x[1]));
  assert.ok(wanted.length > 10);
  for (const name of wanted) assert.match(loaders, new RegExp(`\\n  ${name}: `), name);
});
