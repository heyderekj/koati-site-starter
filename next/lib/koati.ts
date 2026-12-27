import type { Page } from './pages';

/**
 * Koati's one line, and what it needs to know about this build: the same as
 * the Astro starter's. Inert for every visitor; it wakes only when somebody
 * on your team opens the site from Koati, or adds #koati to its address.
 * Set NEXT_PUBLIC_KOATI_SITE (or PUBLIC_KOATI_SITE) to the `ws_…` your
 * board's Website tab shows.
 */
const env = (name: string) => (process.env[name] ?? '').trim();

const site = env('NEXT_PUBLIC_KOATI_SITE') || env('PUBLIC_KOATI_SITE');
const app = env('NEXT_PUBLIC_KOATI_URL') || env('PUBLIC_KOATI_URL') || 'https://koati.app';

const build = (env('WORKERS_CI_COMMIT_SHA') || env('CF_PAGES_COMMIT_SHA') || env('VERCEL_GIT_COMMIT_SHA') || env('COMMIT_REF')).toLowerCase();
const branch = env('WORKERS_CI_BRANCH') || env('CF_PAGES_BRANCH') || env('VERCEL_GIT_COMMIT_REF') || env('BRANCH');
export const isPreview =
    env('VERCEL_ENV') === 'preview' || (env('CONTEXT') !== '' && env('CONTEXT') !== 'production') || (branch !== '' && branch !== (env('PRODUCTION_BRANCH') || 'main'));

export const snippet = site ? { src: `${app}/w.js`, site, build: /^[0-9a-f]{7,40}$/.test(build) ? build : undefined } : null;

const writeSource = isPreview || env('KOATI_SOURCE') === 'always' || process.env.NODE_ENV === 'development';

/** Where a part's words live, as data-koati-src (`file:line`), so the assistant is handed the line a comment is about. Previews only by default. */
export function src(page: Page, key: string): string | undefined {
    if (!writeSource || !page.filePath) return undefined;
    const line = page.raw.split('\n').findIndex((l) => l.trimStart().startsWith(`${key}:`));
    return `${page.filePath}:${line >= 0 ? line + 1 : 1}`;
}
