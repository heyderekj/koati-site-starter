/**
 * Koati's one line, the same as the Astro version's (src/lib/koati.ts).
 * Inert for every visitor: it wakes only when somebody on your team opens
 * the site from Koati, or adds #koati to its address, and it can't change
 * the site. Set NEXT_PUBLIC_KOATI_SITE to the `ws_…` your board's Website
 * tab shows, and NEXT_PUBLIC_KOATI_URL if your Koati isn't koati.app.
 */
const env = (name: string) => (process.env[name] ?? '').trim()

const site = env('NEXT_PUBLIC_KOATI_SITE')
const app = env('NEXT_PUBLIC_KOATI_URL') || 'https://koati.app'

/** The commit this build was made from, as each host names it. Koati's Site view uses it to say which pull request is live. */
const build = (
  env('VERCEL_GIT_COMMIT_SHA') ||
  env('WORKERS_CI_COMMIT_SHA') ||
  env('CF_PAGES_COMMIT_SHA') ||
  env('COMMIT_REF')
).toLowerCase()

export default function KoatiLine() {
  if (!site) return null
  return (
    <script
      src={`${app}/w.js`}
      data-site={site}
      data-build={/^[0-9a-f]{7,40}$/.test(build) ? build : undefined}
      defer
    />
  )
}
