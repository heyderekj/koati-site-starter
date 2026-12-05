import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import matter from 'gray-matter';

/**
 * Every page's words, as a file in content/pages. Change a heading there, or
 * point at it on the live page from Koati and let your assistant change it
 * there for you.
 *
 * `CONTENT` is where the files are in the repository, as Koati names them in
 * a pull request. If you move this app to the repository's root, make it
 * `content/pages`.
 */
export const CONTENT = 'next/content/pages';

const here = join(process.cwd(), 'content/pages');

export type Data = { title: string; description: string; heading: string; lede: string; cta?: { label: string; href: string } };
export type Page = { id: string; filePath: string; data: Data; body: string; raw: string };

export function pages(): Page[] {
    return readdirSync(here)
        .filter((name) => name.endsWith('.md'))
        .map((name) => {
            const raw = readFileSync(join(here, name), 'utf8');
            const { data, content } = matter(raw);
            return { id: name.replace(/\.md$/, ''), filePath: `${CONTENT}/${name}`, data: data as Data, body: content, raw };
        });
}

export function page(id: string): Page | undefined {
    return pages().find((p) => p.id === id);
}
