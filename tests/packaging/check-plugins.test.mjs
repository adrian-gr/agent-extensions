import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { checkPlugins } from './check-plugins.mjs';

const source = fileURLToPath(new URL('../..', import.meta.url));

function scratch(t) {
  const temp = realpathSync(tmpdir());
  const root = mkdtempSync(join(temp, 'plugin-packaging-'));
  assert.equal(dirname(realpathSync(root)), temp);
  t.after(() => rmSync(root, { force: true, recursive: true }));
  return root;
}

test('staged catalogs and packages reject broken paths, anchors and versions', t => {
  const root = scratch(t);
  for (const directory of ['plugins', '.agents', '.claude-plugin']) {
    cpSync(join(source, directory), join(root, directory), { recursive: true });
  }
  checkPlugins(root);
  const mutate = (relativePath, edit, expected) => {
    const path = join(root, relativePath);
    const initial = readFileSync(path, 'utf8');
    writeFileSync(path, edit(initial));
    try { assert.throws(() => checkPlugins(root), expected); }
    finally { writeFileSync(path, initial); }
  };
  mutate('plugins/task/skills/definition/SKILL.md',
    text => text.replace('workflow-contract.md#handoff-block', 'missing.md#handoff-block'), /Missing packaged link/);
  mutate('plugins/task/skills/definition/SKILL.md',
    text => text.replace('#handoff-block', '#missing-anchor'), /Missing anchor/);
  mutate('.claude-plugin/marketplace.json', text => text.replace(/"version": "[^"]+"/, '"version": "0.0.0"'),
    /Catalog version mismatch/);
  mutate('plugins/codex-collaborator/skills/codex-collaborator/SKILL.md',
    text => text.replace('references/codex-integration.md', '../../../task/references/workflow-contract.md'),
    /Missing packaged link/);
});

test('manual skill-only install resolves the shared task contract outside skills', t => {
  const root = scratch(t);
  const task = join(source, 'plugins/task');
  mkdirSync(join(root, 'skills'));
  cpSync(join(task, 'skills/definition'), join(root, 'skills/definition'), { recursive: true });
  cpSync(join(task, 'references'), join(root, 'references'), { recursive: true });
  const skill = join(root, 'skills/definition');
  const sourceText = readFileSync(join(skill, 'SKILL.md'), 'utf8');
  const path = sourceText.match(/\]\((\.\.\/\.\.\/references\/workflow-contract\.md)#handoff-block\)/)[1];
  assert.match(readFileSync(resolve(skill, path), 'utf8'), /^## Handoff block$/m);
});
