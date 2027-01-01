/**
 * A section that isn't the same on every screen: `layoutOnMobile: list` is
 * another layout, and `onMobile: hidden` (or `shown`) is whether it's there.
 * What a screen doesn't say, it takes from the next one up.
 *
 * Such a section is drawn once for each way it is, and CSS shows one of them,
 * so the page stays as static as it was. Any other section is drawn once.
 */
import { LAYOUT } from './looks.mjs';

/** The smaller screens, biggest first, as their properties end. */
const SMALLER = { tablet: 'OnTablet', mobile: 'OnMobile' };

/** Where Koati's breakpoints are too: below 992px is a tablet, below 768px a phone. */
export const CSS =
    '@media (min-width:992px){[data-koati-on]:not([data-koati-on~=desktop]){display:none!important}}' +
    '@media (min-width:768px) and (max-width:991.98px){[data-koati-on]:not([data-koati-on~=tablet]){display:none!important}}' +
    '@media (max-width:767.98px){[data-koati-on]:not([data-koati-on~=mobile]){display:none!important}}';

/**
 * The ways a section is drawn, each with the screens it's for, or `on: null`
 * for one that's the same on all of them. None when it's hidden everywhere.
 *
 * @param {Record<string, unknown>} section
 * @param {import('./props.mjs').Prop[]} props
 * @returns {{ on: string | null, values: Record<string, unknown> }[]}
 */
export function ways({ hidden, ...section }, props) {
    const layouts = props.filter((p) => p.kind === 'choice' && LAYOUT.test(p.name));
    const own = new Set(props.map((p) => p.name));
    const values = { ...section };
    const said = (name) => {
        // One the section has itself is its own to read.
        if (own.has(name)) return undefined;
        delete values[name];

        return section[name];
    };

    let now = { shown: hidden !== true, look: {} };
    const screens = [['desktop', now]];
    for (const [screen, ends] of Object.entries(SMALLER)) {
        const shows = said(`on${ends.slice(2)}`);
        const look = layouts.flatMap((p) => {
            const value = said(p.name + ends);

            return p.options.includes(value) ? [[p.name, value]] : [];
        });
        now = { shown: shows === 'hidden' ? false : shows === 'shown' ? true : now.shown, look: { ...now.look, ...Object.fromEntries(look) } };
        screens.push([screen, now]);
    }

    const drawn = new Map();
    for (const [screen, { shown, look }] of screens) {
        if (!shown) continue;
        const given = { ...values, ...look };
        const as = JSON.stringify(layouts.map((p) => given[p.name] ?? p.default ?? null));
        if (drawn.has(as)) drawn.get(as).on.push(screen);
        else drawn.set(as, { on: [screen], values: given });
    }

    return [...drawn.values()].map(({ on, values }) => ({ on: on.length === screens.length ? null : on.join(' '), values }));
}
