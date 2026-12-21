import type { NextConfig } from 'next'
import { version } from './package.json'

import createMDX from '@next/mdx'
import { withPostHogConfig } from '@posthog/nextjs-config'

import redirects from './config/redirects.js'

import { remoteImagesPatterns } from './config/remoteImagesPatterns'
// The build validates the server contract like the server does: the same
// primitives (`requiredInProduction`, the one error shape), and a variable the
// upload needs is missing exactly where the build runs.
import { env } from './src/env/server'

const withMDX = createMDX({
  extension: /\.mdx$/,
})

/** Build-time inlined values the browser cannot read from `process.env` at
 * runtime. One source each — a twin left to hand drifts silently. */
const browserEnv = {
  ...(process.env.SOURCE_VERSION
    ? { NEXT_PUBLIC_APP_VERSION: process.env.SOURCE_VERSION }
    : {}),
}

const nextConfig = withMDX({
  // The e2e stacks (apps/e2e/stack) serve one patched copy of the build each.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  env: browserEnv,
  pageExtensions: ['ts', 'tsx', 'js', 'jsx', 'md', 'mdx'],
  reactStrictMode: true,
  transpilePackages: ['@nosgestesclimat/core', '@nosgestesclimat/simulator'],
  // ioredis relies on native Node modules and must not be bundled.
  serverExternalPackages: ['ioredis'],
  images: {
    remotePatterns: remoteImagesPatterns,
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  // eslint-disable-next-line @typescript-eslint/require-await
  async redirects() {
    const enRedirects = redirects
      .filter(
        (r) =>
          !r.source.startsWith('/en/') &&
          !r.source.startsWith('/fr/') &&
          !r.source.includes('%')
      )
      .map((r) => ({
        ...r,
        source: `/en${r.source}`,
        destination: r.destination.startsWith('http')
          ? r.destination
          : `/en${r.destination}`,
      }))

    return [...redirects, ...enRedirects]
  },
  // CMS assets are served from S3 by nginx in prod, but Next's image optimizer
  // fetches them via an internal request that bypasses nginx. Without this
  // rewrite, that request gets a 404 and the optimizer returns 400.
  async rewrites() {
    return [
      // Storybook is built into `public/storybook` for review apps. Serving
      // the manager at `/storybook` (no trailing slash) requires the
      // `<base href="/storybook/">` injected by `managerHead` in
      // `.storybook/main.ts`, since its asset paths are relative.
      {
        source: '/storybook',
        destination: '/storybook/index.html',
      },
      {
        source: '/_static/cms/:path*',
        destination:
          'https://nosgestesclimat-prod.s3.fr-par.scw.cloud/cms/:path*',
      },
    ]
  },
  productionBrowserSourceMaps: true,
  turbopack: {
    root: new URL('../../', import.meta.url).pathname,
    rules: {
      '*.yaml': {
        loaders: ['yaml-loader'],
        as: '*.js',
      },
      '*.yml': {
        loaders: ['yaml-loader'],
        as: '*.js',
      },
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
  },
  cacheComponents: true,
  agentRules: false,
  experimental: {
    optimizePackageImports: ['@incubateur-ademe/nosgestesclimat'],
    webpackBuildWorker: true,
    authInterrupts: true,
    mdxRs: true,
    turbopackFileSystemCacheForBuild: false,
    agentUpgrade: false,
  },

  webpack(config) {
    config.module.rules.push({
      test: /\.ya?ml$/,
      use: 'yaml-loader',
    })

    return config
  },
} satisfies NextConfig)

// One release everywhere: the deployed commit SHA, the same string as
// `service.version` — the deploy env already records the environment.
const releaseName = process.env.SOURCE_VERSION ?? version

/** Source maps uploaded to PostHog at build time, then stripped from the
 * output. Serving them live would break on rotating chunk names and publish
 * sources. Skipped locally where there is nothing to symbolicate. */
export default env.POSTHOG_PERSONAL_API_KEY && env.POSTHOG_PROJECT_ID
  ? withPostHogConfig(nextConfig, {
      personalApiKey: env.POSTHOG_PERSONAL_API_KEY,
      projectId: env.POSTHOG_PROJECT_ID,
      // The project is on the EU instance; the package defaults to the US one.
      host: 'https://eu.posthog.com',
      sourcemaps: {
        // The CLI needs a name and a version, and the deploy environment has
        // no git metadata to derive them from: the version is the commit, the
        // name keeps one release timeline across the environments.
        releaseName: 'nosgestesclimat-site',
        releaseVersion: releaseName,
      },
    })
  : nextConfig
