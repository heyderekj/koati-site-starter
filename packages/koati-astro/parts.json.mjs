import { parts } from 'virtual:koati-astro/parts';

/** The sections this site has, what each takes, and where each is drawn. */
export const GET = () =>
    new Response(
        JSON.stringify(
            {
                version: 1,
                parts: Object.entries(parts).map(([part, { name, file, use, props, listed }]) => ({
                    part,
                    name,
                    file,
                    use,
                    props: listed,
                    starts: Object.fromEntries(props.filter((p) => p.default !== undefined).map((p) => [p.name, p.default])),
                    drawn: `${import.meta.env.BASE_URL.replace(/\/$/, '')}/.well-known/koati-parts/${part}`,
                })),
            },
            null,
            2,
        ),
        { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
    );
