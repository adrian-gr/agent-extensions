import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const reading = file => readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

function markdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? markdownFiles(path) : entry.name.endsWith('.md') ? [path] : [];
  });
}

function checkLinks(plugin, file) {
  const slug = title => title.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replaceAll(' ', '-');
  for (const [, href] of reading(file).matchAll(/\[[^\]\n]+\]\(([^\s)]+)\)/g)) {
    if (/^[a-z][a-z+.-]*:/i.test(href)) continue;
    const [path, anchor] = href.split('#');
    const target = path ? resolve(dirname(file), decodeURIComponent(path)) : file;
    assert.ok(!relative(plugin, target).startsWith('..') && existsSync(target),
      `Missing packaged link: ${file} → ${href}`);
    if (anchor && target.endsWith('.md')) {
      const headings = [...reading(target).matchAll(/^#{1,6} (.+)$/gm)].map(match => slug(match[1]));
      assert.ok(headings.includes(anchor), `Missing anchor: ${file} → ${href}`);
    }
  }
}

export function checkPlugins(root) {
  for (const [catalog, host] of [['.claude-plugin/marketplace.json', 'claude'], ['.agents/plugins/marketplace.json', 'codex']]) {
    const marketplace = JSON.parse(reading(join(root, catalog)));
    const names = new Set();
    for (const entry of marketplace.plugins) {
      assert.ok(!names.has(entry.name), `Duplicate catalog entry: ${entry.name}`);
      names.add(entry.name);
      const rootPath = entry.source?.path ?? entry.source;
      assert.equal(rootPath, `./plugins/${entry.name}`, `Catalog source mismatch: ${entry.name}`);
      const plugin = resolve(root, rootPath);
      const manifest = JSON.parse(reading(join(plugin, `.${host}-plugin/plugin.json`)));
      assert.equal(manifest.name, entry.name, `Catalog name mismatch: ${entry.name}`);
      if (entry.version) assert.equal(manifest.version, entry.version, `Catalog version mismatch: ${entry.name}`);
      if (host === 'codex') {
        const claude = JSON.parse(reading(join(plugin, '.claude-plugin/plugin.json')));
        assert.equal(manifest.version, claude.version, `Host version mismatch: ${entry.name}`);
      }
      const skills = resolve(plugin, manifest.skills ?? './skills');
      assert.ok(!relative(plugin, skills).startsWith('..'), `Skills must be packaged: ${entry.name}`);
      const entrypoints = readdirSync(skills, { withFileTypes: true }).filter(entry => entry.isDirectory());
      assert.ok(entrypoints.length, `Missing skills: ${entry.name}`);
      for (const skill of entrypoints) assert.ok(existsSync(join(skills, skill.name, 'SKILL.md')), `Missing SKILL.md: ${skill.name}`);
      for (const file of markdownFiles(plugin)) checkLinks(plugin, file);
    }
    const expected = readdirSync(join(root, 'plugins')).filter(name =>
      existsSync(join(root, 'plugins', name, `.${host}-plugin/plugin.json`)));
    assert.deepEqual([...names].sort(), expected.sort(), `Incomplete ${host} catalog`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  checkPlugins(root);
  console.log('Plugin catalogs and local links passed.');
}
