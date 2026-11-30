import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

interface SiteCopy {
    heading: string;
    lede: string;
    ctaLabel: string;
}

export async function readSiteCopy(): Promise<SiteCopy> {
    const fixture = import.meta.env.DEV && process.env.KOATI_PILOT_CONTENT_FILE;
    if (fixture) return parseCopy(JSON.parse(await readFile(fixture, 'utf8')));

    const { SANITY_PROJECT_ID: project, SANITY_DATASET: dataset = 'production', SANITY_READ_TOKEN: token } = process.env;
    if (!project || !/^[a-z0-9]+$/.test(project) || !/^[a-z0-9_-]+$/.test(dataset)) {
        throw new Error('Set SANITY_PROJECT_ID and SANITY_DATASET for the editorial pilot.');
    }

    const url = new URL(`https://${project}.api.sanity.io/v2025-02-19/data/query/${dataset}`);
    url.searchParams.set('perspective', 'published');
    url.searchParams.set('query', '*[_id == "koati-site-copy"][0]{heading, lede, ctaLabel}');
    const response = await fetch(url, {
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error('Sanity couldn’t provide the published site copy.');

    return parseCopy((await response.json()).result);
}

function parseCopy(value: unknown): SiteCopy {
    if (!value || typeof value !== 'object') throw new Error('Publish the koati-site-copy document in Sanity.');
    const { heading, lede, ctaLabel } = value as Partial<SiteCopy>;
    if ([heading, lede, ctaLabel].some((field) => typeof field !== 'string' || !field.trim())) {
        throw new Error('The published site copy needs a heading, a lede, and a CTA label.');
    }
    return { heading: heading!, lede: lede!, ctaLabel: ctaLabel! };
}

export function revisionOf(fields: string[]): string {
    return createHash('sha256').update(JSON.stringify(fields)).digest('hex');
}
