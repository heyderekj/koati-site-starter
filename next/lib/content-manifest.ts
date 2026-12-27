import type { Data, Page } from './pages';

/**
 * The fields of a page Koati can name, and which of them it can write: the
 * same as the Astro starter's. `key` is the frontmatter key the words live
 * at. Koati writes only a top-level key on one line, so the button's label,
 * inside `cta`, is read but goes to your assistant to change.
 */
export const FIELDS = [
    { slug: 'heading', name: 'Heading', key: 'heading', read: (d: Data) => d.heading },
    { slug: 'lede', name: 'Lede', key: 'lede', read: (d: Data) => d.lede },
    { slug: 'cta_label', name: 'Button label', key: null, read: (d: Data) => d.cta?.label },
] as const;

/** What a part says it shows, for `data-koati-field`. */
export const field = (page: { id: string }, slug: (typeof FIELDS)[number]['slug']) => `${page.id}.${slug}`;

const pathOf = (id: string) => (id === 'index' ? '/' : `/${id}`);

export function manifestFor(pages: Page[], now: Date) {
    return {
        version: 2,
        generated_at: now.toISOString(),
        collections: [
            {
                id: 'pages',
                name: 'Pages',
                slug: 'pages',
                fields: FIELDS.map((f) => ({ slug: f.slug, name: f.name })),
                entries: pages
                    .slice()
                    .sort((a, b) => a.id.localeCompare(b.id))
                    .map((page) => ({
                        id: page.id,
                        slug: page.id,
                        name: page.data.title,
                        url: pathOf(page.id),
                        fields: Object.fromEntries(
                            FIELDS.flatMap((f) => {
                                const text = f.read(page.data);
                                if (typeof text !== 'string') return [];
                                return [[f.slug, f.key && page.filePath ? { text, source: { file: page.filePath, key: f.key } } : { text }]];
                            }),
                        ),
                    })),
            },
        ],
    };
}
