/**
 * Pages kept in Payload, read when the site is built: every published
 * document of one collection, its uploads as addresses and its blocks as the
 * parts take them.
 */
import { collected, placed } from './pages.mjs';

/** Lexical keeps a text's formats as bits. */
const FORMATS = { 1: 'strong', 2: 'em', 4: 'strike-through', 8: 'underline', 16: 'code' };

/**
 * Every published page, by its place on the site.
 *
 * @param {{ url: string, collection?: string, apiKey?: string, users?: string }} from `url` is Payload's own, without `/api`; `users` the collection the key's user is in
 * @returns {Promise<{ id: string, data: Record<string, any>, document: Record<string, any> }[]>}
 */
export async function readPages({ url, collection = 'pages', apiKey, users = 'users' }, warn = console.warn) {
    const home = new URL(url);
    const asked = new URL(`${home.pathname.replace(/\/+$|\/api\/?$/g, '')}/api/${encodeURIComponent(collection)}`, home);
    asked.searchParams.set('depth', '1');
    asked.searchParams.set('pagination', 'false');
    // Next.js keeps what an address gave from one build to the next, so each build asks at its own. Payload ignores it.
    asked.searchParams.set('at', String(Date.now()));
    const response = await fetch(asked, { headers: apiKey ? { Authorization: `${users} API-Key ${apiKey}` } : {}, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Payload didn’t give the pages (${response.status}). Check the address, the collection and, when only its users may read it, the key.`);

    // One never published yet is given to a key that may see it.
    const documents = (await response.json()).docs.filter((one) => (one._status ?? 'published') === 'published');
    const at = placed(documents, { cms: 'Payload', slug: (one) => one.slug, name: (one) => `${collection}/${one.id}`, warn });

    return [...at].map(([id, document]) => {
        const list = listOf(document);
        const data = plain(document, home);

        return { id, data: { ...data, ...(list && { sections: data[list], list }), document: `payload/${collection}/${document.id}` }, document };
    });
}

/**
 * The same, as an Astro collection.
 *
 * @param {Parameters<typeof readPages>[0]} from
 */
export const payloadPages = (from) => collected('koati-astro-payload', (warn) => readPages(from, warn));

const isBlock = (one) => typeof one?.blockType === 'string';

/** The document's blocks field: `sections` or `layout`, or the only one with any in it. */
function listOf(document) {
    const held = Object.keys(document).filter((name) => Array.isArray(document[name]) && document[name].every(isBlock));

    return ['sections', 'layout'].find((name) => held.includes(name)) ?? held.find((name) => document[name].length) ?? null;
}

/** What a part takes from what Payload keeps: a picture is its address, with its alt text beside it, and formatted text is blocks until a part that takes it is drawn. */
export function plain(value, home) {
    if (Array.isArray(value)) return value.map((one) => plain(one, home));
    if (!value || typeof value !== 'object') return value ?? undefined;
    if (Array.isArray(value.root?.children)) return blocks(value.root.children, home);
    if (isUpload(value)) return new URL(value.url, home).href;

    const { id, blockType, blockName, ...fields } = value;
    const kept = Object.fromEntries(Object.entries(fields).map(([name, inside]) => [name, isRelated(inside) || (Array.isArray(inside) && inside.some(isDocument)) ? undefined : plain(inside, home)]));
    // Payload gives a group nobody filled in as its fields, all empty.
    if (id === undefined && !isBlock(value) && Object.values(kept).every((one) => one === undefined || one === '' || one === false)) return undefined;
    for (const [name, inside] of Object.entries(fields)) {
        if (isUpload(inside) && inside.alt && fields[`${name}Alt`] === undefined) kept[`${name}Alt`] = inside.alt;
    }

    return { ...(isBlock(value) && { _type: blockType }), ...(id !== undefined && { _key: String(id) }), ...kept };
}

const isUpload = (value) => typeof value?.url === 'string' && typeof value.mimeType === 'string';

/** Another document, which can be a person with their email: never the page's to show. A row of a list has an id too, but no dates. */
const isDocument = (value) => !isUpload(value) && (typeof value?.updatedAt === 'string' || typeof value?.relationTo === 'string');
const isRelated = (value) => isDocument(value) || (!isUpload(value) && !Array.isArray(value) && value?.id !== undefined);

/** Lexical's paragraphs as Sanity's blocks, which `rich.mjs` draws. */
function blocks(nodes, home) {
    return nodes.flatMap((node) => {
        if (node.type === 'list') return items(node, 1);
        if (node.type === 'upload' && isUpload(node.value)) return [{ _type: 'image', src: new URL(node.value.url, home).href, alt: node.value.alt }];
        const style = { paragraph: 'normal', heading: node.tag, quote: 'blockquote' }[node.type];

        return [style ? block(node.children, { style }) : { _type: node.fields?.blockType ?? node.type }];
    });
}

function items(list, level) {
    return list.children.flatMap((item) => {
        // A list inside a list is an item of its own in Lexical.
        const lists = item.children.filter((one) => one.type === 'list');
        const words = item.children.filter((one) => one.type !== 'list');

        return [...(words.length || !lists.length ? [block(words, { listItem: list.listType === 'number' ? 'number' : 'bullet', level })] : []), ...lists.flatMap((one) => items(one, level + 1))];
    });
}

function block(nodes = [], about) {
    const markDefs = [];
    const spans = (all, link) =>
        all.flatMap((node) => {
            if (node.type === 'linebreak') return [{ _type: 'span', text: '\n', marks: link }];
            if (typeof node.text === 'string') return [{ _type: 'span', text: node.text, marks: [...link, ...Object.keys(FORMATS).filter((bit) => node.format & bit).map((bit) => FORMATS[bit])] }];
            if (!['link', 'autolink'].includes(node.type) || node.fields?.linkType === 'internal' || typeof node.fields?.url !== 'string') return spans(node.children ?? [], link);
            markDefs.push({ _type: 'link', _key: `l${markDefs.length}`, href: node.fields.url });

            return spans(node.children, [markDefs.at(-1)._key]);
        });

    return { _type: 'block', ...about, children: spans(nodes, []), markDefs };
}
