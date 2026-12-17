import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { reviewSnapshot } from '../../plugins/codex-collaborator/skills/codex-collaborator/scripts/review-snapshot.mjs';

function fixture(t) {
  const tmp = realpathSync(tmpdir());
  const root = mkdtempSync(join(tmp, 'review-snapshot-'));
  assert.equal(dirname(realpathSync(root)), tmp);
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const checkout = join(root, 'first checkout');
  mkdirSync(checkout);
  const git = (...args) => execFileSync('git', [
    '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false',
    '-c', 'core.hooksPath=.git/no-fixture-hooks', '-c', 'user.name=Fixture',
    '-c', 'user.email=fixture@example.test', ...args,
  ], { cwd: checkout, encoding: 'utf8' });
  const write = (file, content) => writeFileSync(join(checkout, file), content);
  git('init', '-q');
  mkdirSync(join(checkout, 'reviews'));
  write('subject.txt', 'base\n');
  write('reviews/result.md', 'original review\n');
  git('add', '--', 'subject.txt', 'reviews/result.md');
  git('commit', '-qm', 'Fixture baseline');
  return { root, checkout, git, write };
}

test('captures offsetting staged and unstaged edits independently', t => {
  const { checkout, git, write } = fixture(t);
  const original = reviewSnapshot(checkout);
  write('subject.txt', 'staged\n');
  git('add', '--', 'subject.txt');
  write('subject.txt', 'base\n');
  assert.equal(git('diff', 'HEAD', '--binary'), '');
  const current = reviewSnapshot(checkout);
  assert.notEqual(current.staged, original.staged);
  assert.notEqual(current.unstaged, original.unstaged);
  assert.notEqual(current.fingerprint, original.fingerprint);
  assert.deepEqual(reviewSnapshot(checkout), current);
});

test('binds checkout and captures untracked paths and binary content', t => {
  const { root, checkout, git, write } = fixture(t);
  const second = join(root, 'second checkout');
  git('worktree', 'add', '--detach', second, 'HEAD');
  const original = reviewSnapshot(checkout);
  const other = reviewSnapshot(second);
  assert.equal(original.head, other.head);
  assert.notEqual(original.fingerprint, other.fingerprint);
  write('fixture [é] with spaces.bin', Buffer.from([0, 100]));
  const added = reviewSnapshot(checkout);
  assert.notEqual(added.untracked, original.untracked);
  write('fixture [é] with spaces.bin', Buffer.from([0, 101]));
  assert.notEqual(reviewSnapshot(checkout).untracked, added.untracked);
});

test('approved record output does not mask other staged or unstaged evidence', t => {
  const { checkout, git, write } = fixture(t);
  const exclude = ['reviews/result.md'];
  const original = reviewSnapshot(checkout, exclude);
  write('reviews/result.md', 'staged review\n');
  git('add', '--', 'reviews/result.md');
  write('reviews/result.md', 'updated review\n');
  assert.deepEqual(reviewSnapshot(checkout, exclude), original);
  assert.notEqual(reviewSnapshot(checkout).fingerprint, original.fingerprint);
  write('subject.txt', 'changed\n');
  assert.notEqual(reviewSnapshot(checkout, exclude).fingerprint, original.fingerprint);
  assert.throws(() => reviewSnapshot(checkout, ['reviews']), /Whole-directory/);
  assert.throws(() => reviewSnapshot(checkout, ['../outside']), /exact repository-relative/);
});

test('fails closed when the index hides worktree edits', t => {
  const { checkout, git } = fixture(t);
  git('update-index', '--assume-unchanged', 'subject.txt');
  assert.throws(() => reviewSnapshot(checkout), /hidden index entries/);
});

test('pinned reads and path-scoped commits preserve unrelated work', t => {
  const { git, write } = fixture(t);
  const candidate = git('rev-parse', '--verify', 'HEAD^{commit}').trim();
  write('subject.txt', 'live code\n');
  git('add', '--', 'subject.txt');
  write('reviews/result.md', 'record-only disposition\n');
  git('commit', '-qm', 'Fixture review record', '--', 'reviews/result.md');
  assert.equal(git('show', `${candidate}:subject.txt`), 'base\n');
  assert.equal(git('diff', '--name-only', candidate, 'HEAD').trim(), 'reviews/result.md');
  assert.equal(git('diff', '--cached', '--name-only').trim(), 'subject.txt');
});
