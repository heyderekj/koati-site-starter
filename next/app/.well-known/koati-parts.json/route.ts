import { sections } from '@/lib/sections';

/** The sections this site has, what each takes, and where each is drawn: how Koati knows what can go on a page. */
export const dynamic = 'force-static';

export function GET() {
    return new Response(JSON.stringify(sections.list(), null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
