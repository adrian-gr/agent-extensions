import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

test('baseline review fingerprint misses offsetting index and worktree changes', t => {
  const tempRoot = realpathSync(tmpdir());
  const checkout = mkdtempSync(join(tempRoot, 'plugin-workflow-fixture-'));
  assert.equal(dirname(realpathSync(checkout)), tempRoot);
  t.after(() => rmSync(checkout, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', [
    '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false',
    '-c', 'core.hooksPath=.git/no-fixture-hooks', '-c', 'user.name=Fixture',
    '-c', 'user.email=fixture@example.test', ...args,
  ], { cwd: checkout, encoding: 'utf8' });
  git('init', '-q');
  const subject = join(checkout, 'subject.txt');
  writeFileSync(subject, 'base\n');
  git('add', '--', 'subject.txt');
  git('commit', '-qm', 'Fixture baseline');
  const baseline = git('diff', 'HEAD', '--binary');
  writeFileSync(subject, 'staged\n');
  git('add', '--', 'subject.txt');
  writeFileSync(subject, 'base\n');
  assert.notEqual(git('diff', '--cached', '--binary'), '');
  assert.notEqual(git('diff', '--binary'), '');
  assert.equal(git('diff', 'HEAD', '--binary'), baseline);
  assert.equal(git('ls-files', '-o', '--exclude-standard'), '');
});
