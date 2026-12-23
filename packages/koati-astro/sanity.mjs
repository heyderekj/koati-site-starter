/**
 * Pages kept in Sanity, read when the site is built: every published
 * document of one type, its picture fields as addresses and its sections as
 * the parts take them.
 */
const VERSION = 'v2025-02-19';

/**
 * @param {{ projectId: string, dataset?: string, token?: string, type?: string }} from
 * @returns {import('astro/loaders').Loader}
 */
export function sanityPages({ projectId, dataset = 'production', token, type = 'page' }) {
    return {
        name: 'koati-astro-sanity',
        async load({ store, parseData, generateDigest }) {
            if (!/^[a-z0-9-]+$/.test(projectId) || !/^[a-z0-9_-]+$/.test(dataset)) throw new Error('That isn’t a Sanity project and dataset.');

            const url = new URL(`https://${projectId}.api.sanity.io/${VERSION}/data/query/${dataset}`);
            url.searchParams.set('query', '*[_type == $type]');
            url.searchParams.set('$type', JSON.stringify(type));
            url.searchParams.set('perspective', 'published');
            const response = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(15000) });
            if (!response.ok) throw new Error(`Sanity didn’t give the pages (${response.status}). Check the project, the dataset and, for a private dataset, the token.`);

            const pages = await Promise.all(
                (await response.json()).result.map(async (document) => {
                    const id = idOf(document);
                    const data = await parseData({ id, data: { ...plain(document, { projectId, dataset }), document: document._id } });

                    return { id, data, digest: generateDigest(document) };
                }),
            );
            store.clear();
            pages.forEach((page) => store.set(page));
        },
    };
}

/** The page's place on the site from its slug; the home page is `index`, as it is in files. */
function idOf(document) {
    const slug = String(document.slug?.current ?? document._id).replace(/^\/+|\/+$/g, '');

    return ['', 'home'].includes(slug) ? 'index' : slug;
}

/** What a part takes from what Sanity keeps: a picture is its address, and a string is its words. */
export function plain(value, at) {
    if (Array.isArray(value)) return value.map((one) => plain(one, at));
    if (!value || typeof value !== 'object') return value ?? undefined;
    if (value.asset?._ref) return imageUrl(value.asset._ref, at);
    // Mast for Sanity keeps a string beside a note of where it came from.
    if (value._type === 'smartString') return value.staticValue;

    return Object.fromEntries(Object.entries(value).map(([name, inside]) => [name, plain(inside, at)]));
}

function imageUrl(ref, { projectId, dataset }) {
    const [, id, size, kind] = ref.match(/^image-(\w+)-(\d+x\d+)-(\w+)$/) ?? [];

    return id && `https://cdn.sanity.io/images/${projectId}/${dataset}/${id}-${size}.${kind}`;
}
