/**
 * Pages kept in Sanity, read when the site is built: every published
 * document of one type, its picture fields as addresses and its sections as
 * the parts take them.
 */
import { isBlocks } from './rich.mjs';

const VERSION = 'v2025-02-19';

/**
 * @param {{ projectId: string, dataset?: string, token?: string, type?: string }} from
 * @returns {import('astro/loaders').Loader}
 */
export function sanityPages({ projectId, dataset = 'production', token, type = 'page' }) {
    return {
        name: 'koati-astro-sanity',
        async load({ store, parseData, generateDigest, logger }) {
            if (!/^[a-z0-9-]+$/.test(projectId) || !/^[a-z0-9_-]+$/.test(dataset)) throw new Error('That isn’t a Sanity project and dataset.');

            const url = new URL(`https://${projectId}.api.sanity.io/${VERSION}/data/query/${dataset}`);
            url.searchParams.set('query', '*[_type == $type]');
            url.searchParams.set('$type', JSON.stringify(type));
            url.searchParams.set('perspective', 'published');
            const response = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(15000) });
            if (!response.ok) throw new Error(`Sanity didn’t give the pages (${response.status}). Check the project, the dataset and, for a private dataset, the token.`);

            const at = new Map();
            for (const document of (await response.json()).result) {
                const id = idOf(document);
                if (id === null) logger.warn(`“${document.title ?? document._id}” has no slug in Sanity, so it has no address. It’s left off the site.`);
                else if (at.has(id)) throw new Error(`Two pages in Sanity have the same address, ${id === 'index' ? 'the front page' : `“/${id}”`}: ${at.get(id)._id} and ${document._id}. Change one’s slug.`);
                else at.set(id, document);
            }
            const pages = await Promise.all(
                [...at].map(async ([id, document]) => {
                    const data = await parseData({ id, data: { ...plain(document, { projectId, dataset }), document: document._id } });

                    return { id, data, digest: generateDigest(document) };
                }),
            );
            store.clear();
            pages.forEach((page) => store.set(page));
        },
    };
}

/** The page's place on the site from its slug; the home page is `index`, as it is in files. Null for one without a slug. */
function idOf(document) {
    const slug = document.slug?.current?.replace(/^\/+|\/+$/g, '') ?? null;

    return ['', 'home'].includes(slug) ? 'index' : slug;
}

/** What a part takes from what Sanity keeps: a picture is its address and a string is its words. Formatted text stays blocks until a part that takes it is drawn. */
export function plain(value, at) {
    if (isBlocks(value)) return value.map((one) => (one?.asset?._ref ? { ...one, src: imageUrl(one.asset._ref, at) } : one));
    if (Array.isArray(value)) return value.map((one) => plain(one, at));
    if (!value || typeof value !== 'object') return value ?? undefined;
    // One taken off leaves its `image` behind with nothing in it.
    if (value.asset?._ref || ['image', 'file'].includes(value._type)) return imageUrl(value.asset?._ref ?? '', at);
    // Mast for Sanity keeps a string beside a note of where it came from.
    if (value._type === 'smartString') return value.staticValue;

    return Object.fromEntries(Object.entries(value).map(([name, inside]) => [name, plain(inside, at)]));
}

function imageUrl(ref, { projectId, dataset }) {
    const [, id, size, kind] = ref.match(/^image-(\w+)-(\d+x\d+)-(\w+)$/) ?? [];

    return id && `https://cdn.sanity.io/images/${projectId}/${dataset}/${id}-${size}.${kind}`;
}
