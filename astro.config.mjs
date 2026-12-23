// @ts-check
import vercel from '@astrojs/vercel';
import { defineConfig } from 'astro/config';
import outboard from '@nocodesupplyco/outboard/astro';
import koati from 'koati-astro';

/**
 * `koati()` is `packages/koati-astro`: the pages' sections, listed and drawn
 * for Koati when the site is built.
 *
 * Static output, no adapter, so the same build runs on Cloudflare, Netlify
 * and Vercel. Nothing here needs to run on a request.
 *
 * Outboard (comments and editing on the page itself) runs in `astro dev`.
 * A static build has no server for it, so the live site ships without it
 * until someone hosts it for the team (README § Comment and edit on the page).
 */
const pilot = process.env.KOATI_SANITY_PILOT === '1';

export default defineConfig({
    adapter: pilot ? vercel() : undefined,
    integrations: [koati(), ...(pilot ? [{
        name: 'koati-editorial-pilot',
        hooks: {
            'astro:config:setup': ({ injectRoute }) => {
                for (const pattern of ['/pilot', '/pilot/contact']) {
                    injectRoute({ pattern, entrypoint: './src/pilot/site-copy.astro', prerender: false });
                }
            },
        },
    }] : [outboard()])],
    site: process.env.PUBLIC_SITE_URL ?? 'http://localhost:4321',
    trailingSlash: 'never',
    build: { format: 'file' },
    devToolbar: { enabled: false },
});
