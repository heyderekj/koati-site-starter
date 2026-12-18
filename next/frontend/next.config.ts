import path from 'node:path'

import {withOutboard} from '@nocodesupplyco/outboard/next'
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants'
import type {NextConfig} from 'next'

const nextConfig: NextConfig = {
  turbopack: {
    // Lock workspace root to the mast-sanity monorepo root so Turbopack
    // doesn't traverse into ~/ when a stray package-lock.json exists in
    // a parent directory. Hardcoded to avoid __dirname resolution issues
    // in the TS config loader.
    // Koati: the folder above frontend/, wherever it sits, rather than one machine's path.
    root: path.resolve(process.cwd(), '..'),
  },
  env: {
    // Matches the behavior of `sanity dev` which sets styled-components to use the fastest way of inserting CSS rules in both dev and production. It's default behavior is to disable it in dev mode.
    SC_DISABLE_SPEEDY: 'false',
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
      },
    ],
  },
  // Disable the dev indicator (Next.js logo button in bottom-left corner)
  // Errors still show in console and error overlay
  devIndicators: false,
}

/**
 * Koati: Outboard marks elements with their source in `next dev` and keeps
 * itself out of the server bundle. Its folder is outboard/ beside this file.
 */
export default (phase: string) => {
  if (phase === PHASE_DEVELOPMENT_SERVER)
    process.env.OUTBOARD_ROOT ??= path.resolve(process.cwd(), 'outboard')
  // Outboard's own config type is narrower than Next's turbopack rules; this config sets none.
  return withOutboard({...nextConfig, agentRules: false} as Parameters<typeof withOutboard>[0])
}
