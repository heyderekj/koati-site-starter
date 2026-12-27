/** Pages from a CMS, whichever it is: each at its place on the site, and all of them as an Astro collection. */

/**
 * Every document by its place: its slug, or `index` for the home page, as it is in files.
 *
 * @template T
 * @param {T[]} documents
 * @param {{ cms: string, slug: (document: T) => string | null | undefined, name: (document: T) => string, warn: (says: string) => void }} how
 * @returns {Map<string, T>}
 */
export function placed(documents, { cms, slug, name, warn }) {
    const at = new Map();
    for (const document of documents) {
        const path = slug(document)?.replace(/^\/+|\/+$/g, '') ?? null;
        const id = ['', 'home'].includes(path) ? 'index' : path;
        if (id === null) warn(`“${document.title ?? name(document)}” has no slug in ${cms}, so it has no address. It’s left off the site.`);
        else if (at.has(id)) throw new Error(`Two pages in ${cms} have the same address, ${id === 'index' ? 'the front page' : `“/${id}”`}: ${name(at.get(id))} and ${name(document)}. Change one’s slug.`);
        else at.set(id, document);
    }

    return at;
}

/**
 * @param {string} name
 * @param {(warn: (says: string) => void) => Promise<{ id: string, data: Record<string, any>, document: Record<string, any> }[]>} read
 * @returns {import('astro/loaders').Loader}
 */
export function collected(name, read) {
    return {
        name,
        async load({ store, parseData, generateDigest, logger }) {
            const pages = await Promise.all(
                (await read((says) => logger.warn(says))).map(async ({ id, data, document }) => ({ id, data: await parseData({ id, data }), digest: generateDigest(document) })),
            );
            store.clear();
            pages.forEach((page) => store.set(page));
        },
    };
}
