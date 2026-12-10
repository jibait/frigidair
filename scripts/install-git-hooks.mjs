/**
 * Points Git to the versioned hooks of .githooks/ (pre-commit secret scan,
 * docs/04-bonnes-pratiques.md §6). Runs on `pnpm install` through the
 * "prepare" script of package.json.
 *
 * Relies on Git's own `core.hooksPath` setting rather than a hooks package:
 * no extra dependency, and no install script to allow in pnpm-workspace.yaml.
 *
 * Does nothing outside a Git working copy (a deployment building from an
 * archive, for example): there is no commit to protect there.
 */
import { execFileSync } from 'node:child_process'

const HOOKS_DIR = '.githooks'

/** True when the current directory belongs to a Git working copy. */
function isInsideGitWorkTree() {
  try {
    const output = execFileSync('git', ['rev-parse', '--is-inside-work-tree'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return output.trim() === 'true'
  }
  catch {
    // Git is not installed, or this is not a repository.
    return false
  }
}

if (isInsideGitWorkTree()) {
  execFileSync('git', ['config', 'core.hooksPath', HOOKS_DIR], { stdio: 'inherit' })
  console.info(`Git hooks enabled from ${HOOKS_DIR}/`)
}
else {
  console.info('Not a Git working copy: Git hooks not installed.')
}
