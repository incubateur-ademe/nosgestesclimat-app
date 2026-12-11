import { spawnSync } from 'node:child_process'
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const storybookOutput = 'storybook-static'
const storybookPublicDir = path.join('public', 'storybook')

const isReviewApp =
  process.env.IS_REVIEW_APP === 'true' || /-pr\d+$/.test(process.env.APP ?? '')

const run = (command, args) => spawnSync(command, args, { stdio: 'inherit' })

const logStorybookFailure = (title, lines) => {
  console.error(['', `-----> ${title}`, ...lines, ''].join('\n'))
}

const buildStorybook = () => {
  // `staticDirs` copies `public/` into the Storybook output. Removing a
  // previous build first avoids embedding it into the new one.
  rmSync(storybookPublicDir, { recursive: true, force: true })
  rmSync(storybookOutput, { recursive: true, force: true })

  const result = run('pnpm', ['run', 'storybook:build'])

  if (result.error || result.status !== 0) {
    logStorybookFailure('Storybook build failed', [
      '       command: pnpm run storybook:build',
      `       exit code: ${result.status ?? 'unknown'}`,
      ...(result.error ? [`       error: ${result.error.message}`] : []),
      '       continuing without /storybook',
    ])
    rmSync(storybookOutput, { recursive: true, force: true })
    return
  }

  try {
    renameSync(storybookOutput, storybookPublicDir)

    const indexPath = path.join(storybookPublicDir, 'index.html')
    const html = readFileSync(indexPath, 'utf8')
    const base = '<base href="/storybook/">'

    if (!html.includes(base)) {
      const patched = html.replace('<head>', `<head>${base}`)
      if (patched === html) {
        throw new Error(`could not find <head> in ${indexPath}`)
      }
      writeFileSync(indexPath, patched)
    }
  } catch (error) {
    logStorybookFailure('Storybook output could not be prepared', [
      `       ${error instanceof Error ? error.message : String(error)}`,
      '       continuing without /storybook',
    ])
    rmSync(storybookPublicDir, { recursive: true, force: true })
    rmSync(storybookOutput, { recursive: true, force: true })
  }
}

if (isReviewApp) {
  buildStorybook()
}

const next = run('pnpm', ['run', 'build:next'])
process.exit(next.status ?? 1)
