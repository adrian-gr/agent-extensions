import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readlinkSync, realpathSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const digest = value => createHash('sha256').update(value).digest('hex');

function paths(buffer) {
  const decoded = buffer.toString('utf8');
  if (!Buffer.from(decoded).equals(buffer)) throw new Error('Git returned a non-UTF-8 path');
  return decoded.split('\0').slice(0, -1);
}

export function reviewSnapshot(checkout, exclude = []) {
  const worktree = realpathSync(checkout);
  const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], {
    cwd: worktree,
    maxBuffer: 64 * 1024 * 1024,
  });
  const gitRoot = realpathSync(git('rev-parse', '--show-toplevel').toString('utf8').replace(/\r?\n$/, ''));
  if (relative(worktree, gitRoot)) {
    throw new Error('Pass the root of the recorded worktree');
  }
  const exclusions = [...new Set(exclude)].sort();
  for (const file of exclusions) {
    if (isAbsolute(file) || /^[A-Za-z]:/.test(file) || file.includes('\\')
        || file.split('/').some(part => !part || part === '.' || part === '..' || part === '.git')) {
      throw new Error('Exclusions must be exact repository-relative record paths');
    }
    const literal = `:(top,literal)${file}`;
    const descendants = paths(git('ls-files', '-z', '--', literal)).some(path => path !== file);
    if (descendants || lstatSync(resolve(worktree, file), { throwIfNoEntry: false })?.isDirectory()
        || git('ls-tree', 'HEAD', '--', literal.replace(':(top,literal)', '')).toString().startsWith('040000 ')) {
      throw new Error('Whole-directory exclusions are unsupported');
    }
  }
  const scope = exclusions.map(file => `:(top,exclude,literal)${file}`);
  const head = git('rev-parse', '--verify', 'HEAD^{commit}').toString().trim();
  const index = git('ls-files', '--stage', '-z', '--', ...scope);
  const hidden = paths(git('ls-files', '-v', '-z', '--', ...scope));
  if (paths(index).some(entry => entry.startsWith('160000 '))
      || hidden.some(entry => /^[a-zS] /.test(entry))
      || git('ls-files', '--unmerged', '-z', '--', ...scope).length) {
    throw new Error('Snapshot cannot cover submodules, unresolved merges or hidden index entries');
  }
  const diff = ['--binary', '--no-ext-diff', '--no-textconv', '--no-color', '--no-renames',
    '--no-relative', '--ignore-submodules=none'];
  const staged = git('diff', '--cached', ...diff, head, '--', ...scope);
  const unstaged = git('diff', ...diff, '--', ...scope);
  const untracked = paths(git('ls-files', '--others', '--exclude-standard', '-z', '--', ...scope))
    .sort()
    .map(file => {
      const absolute = resolve(worktree, file);
      const stat = lstatSync(absolute);
      if (stat.isSymbolicLink()) return [file, 'symlink', digest(readlinkSync(absolute, { encoding: 'buffer' }))];
      if (!stat.isFile()) throw new Error(`Cannot snapshot untracked path: ${file}`);
      return [file, stat.mode & 0o111, digest(readFileSync(absolute))];
    });
  if (git('rev-parse', '--verify', 'HEAD^{commit}').toString().trim() !== head) {
    throw new Error('HEAD changed during capture');
  }
  const snapshot = {
    worktree, head, exclusions, index: digest(index), staged: digest(staged),
    unstaged: digest(unstaged), untracked: digest(JSON.stringify(untracked)),
  };
  return { ...snapshot, fingerprint: digest(JSON.stringify(snapshot)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , checkout, ...exclude] = process.argv;
  try {
    if (!checkout) throw new Error('Usage: review-snapshot.mjs <worktree> [<approved record path>...]');
    console.log(JSON.stringify(reviewSnapshot(checkout, exclude)));
  } catch (error) {
    console.error(`Review snapshot unavailable: ${error.message}`);
    process.exitCode = 1;
  }
}
