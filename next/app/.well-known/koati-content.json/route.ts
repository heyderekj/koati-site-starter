import { manifestFor } from '@/lib/content-manifest';
import { pages } from '@/lib/pages';

/**
 * The site's words, as Koati reads them: every page's fields and the file
 * and key each lives at, written on every build from the same files the
 * pages are built from. Koati fetches this one file. With it, a word changed
 * in Koati becomes a commit on a `koati/` branch and a pull request a person
 * merges. The format: Koati's docs/content-view.md § A site you own, version 2.
 */
export const dynamic = 'force-static';

export async function GET() {
    return new Response(JSON.stringify(manifestFor(await pages(), new Date()), null, 2), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
}
