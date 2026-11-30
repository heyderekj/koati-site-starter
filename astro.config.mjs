// @ts-check
import vercel from '@astrojs/vercel';
import { defineConfig } from 'astro/config';

/**
 * Static output, no adapter, so the same build runs on Cloudflare, Netlify
 * and Vercel. Nothing here needs to run on a request.
 */
const pilot = process.env.KOATI_SANITY_PILOT === '1';

export default defineConfig({
    adapter: pilot ? vercel() : undefined,
    integrations: pilot ? [{
        name: 'koati-editorial-pilot',
        hooks: {
            'astro:config:setup': ({ injectRoute }) => {
                for (const pattern of ['/pilot', '/pilot/contact']) {
                    injectRoute({ pattern, entrypoint: './src/pilot/site-copy.astro', prerender: false });
                }
            },
        },
    }] : [],
    site: process.env.PUBLIC_SITE_URL ?? 'http://localhost:4321',
    trailingSlash: 'never',
    build: { format: 'file' },
    devToolbar: { enabled: false },
});
