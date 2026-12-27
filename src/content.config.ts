import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { payloadPages } from 'koati-astro/payload';
import { sanityPages } from 'koati-astro/sanity';
import { env } from './lib/koati';

/**
 * Every page's words, as a file. Change a heading here, or point at it on the
 * live page from Koati and let your assistant change it here for you.
 *
 * Or every page's words in Sanity or Payload, once the build knows where
 * (README § Pages in Sanity, § Pages in Payload). The pages are the same any way.
 */
const projectId = env('SANITY_PROJECT_ID');
const payload = env('PAYLOAD_URL');

const pages = defineCollection({
    loader:
        projectId && process.env.KOATI_SANITY_PILOT !== '1'
            ? sanityPages({ projectId, dataset: env('SANITY_DATASET') || undefined, token: env('SANITY_READ_TOKEN') })
            : payload
              ? payloadPages({ url: payload, collection: env('PAYLOAD_COLLECTION') || undefined, apiKey: env('PAYLOAD_API_KEY'), users: env('PAYLOAD_USERS') || undefined })
              : glob({ pattern: '**/*.md', base: './src/content/pages' }),
    schema: z.object({
        title: z.string(),
        description: z.string(),
        heading: z.string(),
        lede: z.string(),
        cta: z.object({ label: z.string(), href: z.string() }).optional(),
        /** The rest of the page, top to bottom: each names its part (a file in src/components/sections) and holds what that part takes. */
        sections: z.array(z.record(z.string(), z.unknown())).optional(),
        /** The field its sections are in, when that isn't `sections`. */
        list: z.string().optional(),
        /** The page's document in Sanity or Payload, when it's kept there. */
        document: z.string().optional(),
    }),
});

export const collections = { pages };
