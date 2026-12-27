import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import matter from 'gray-matter';
import { readPages } from 'koati-next/sanity';

/**
 * Every page's words, as a file in content/pages. Change a heading there, or
 * point at it on the live page from Koati and let your assistant change it
 * there for you.
 *
 * `CONTENT` is where the files are in the repository, as Koati names them in
 * a pull request. If you move this app to the repository's root, make it
 * `content/pages`.
 *
 * Or every page's words in Sanity, once the build knows which project
 * (README § Pages in Sanity). The pages are the same either way.
 */
export const CONTENT = 'next/content/pages';

const here = join(process.cwd(), 'content/pages');

export type Data = { title: string; description: string; heading: string; lede: string; cta?: { label: string; href: string }; sections?: Record<string, unknown>[]; document?: string };
export type Page = { id: string; filePath?: string; data: Data; body: string; raw: string };

const env = (name: string) => (process.env[name] ?? '').trim();
const projectId = env('SANITY_PROJECT_ID');

/** Read once for the whole build. */
let kept: Promise<Page[]> | undefined;

export function pages(): Promise<Page[]> {
    if (process.env.NODE_ENV === 'development') return read();

    return (kept ??= read());
}

async function read(): Promise<Page[]> {
    if (projectId) {
        const from = { projectId, dataset: env('SANITY_DATASET') || undefined, token: env('SANITY_READ_TOKEN') };

        return (await readPages(from)).map(({ id, data }) => {
            const missing = ['title', 'description', 'heading', 'lede'].filter((name) => typeof data[name] !== 'string');
            if (missing.length) throw new Error(`The page “${id}” in Sanity has no ${missing.join(', ')}. Fill it in and publish it again.`);

            return { id, data: data as Data, body: '', raw: '' };
        });
    }

    return readdirSync(here)
        .filter((name) => name.endsWith('.md'))
        .map((name) => {
            const raw = readFileSync(join(here, name), 'utf8');
            const { data, content } = matter(raw);
            return { id: name.replace(/\.md$/, ''), filePath: `${CONTENT}/${name}`, data: data as Data, body: content, raw };
        });
}

export async function page(id: string): Promise<Page | undefined> {
    return (await pages()).find((p) => p.id === id);
}
