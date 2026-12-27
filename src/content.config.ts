import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { sanityPages } from 'koati-astro/sanity';
import { env } from './lib/koati';

/**
 * Every page's words, as a file. Change a heading here, or point at it on the
 * live page from Koati and let your assistant change it here for you.
 *
 * Or every page's words in Sanity, once the build knows which project
 * (README § Pages in Sanity). The pages are the same either way.
 */
const projectId = env('SANITY_PROJECT_ID');

const pages = defineCollection({
    loader:
        projectId && process.env.KOATI_SANITY_PILOT !== '1'
            ? sanityPages({ projectId, dataset: env('SANITY_DATASET') || undefined, token: env('SANITY_READ_TOKEN') })
            : glob({ pattern: '**/*.md', base: './src/content/pages' }),
    schema: z.object({
        title: z.string(),
        description: z.string(),
        heading: z.string(),
        lede: z.string(),
        cta: z.object({ label: z.string(), href: z.string() }).optional(),
        /** The rest of the page, top to bottom: each names its part (a file in src/components/sections) and holds what that part takes. */
        sections: z.array(z.record(z.string(), z.unknown())).optional(),
        /** The page's document in Sanity, when it's kept there. */
        document: z.string().optional(),
    }),
});

export const collections = { pages };
