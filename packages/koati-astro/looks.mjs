/**
 * How a section can look, and what stands in it until somebody writes the
 * copy. Every look is drawn when the site is built, so Koati can show a new
 * section in its place, in the site's own markup and styles, on a site that
 * has no server to ask.
 */

/** The most looks one section is drawn in. Past it, one choice is changed at a time. */
const MOST = 48;

/** The choice that is how a section is laid out. */
export const LAYOUT = /^(layout|variant|composition)$/i;

/** @param {import('./props.mjs').Prop[]} props */
export function looksOf(props) {
    const choices = props
        .filter((p) => p.kind === 'choice' || p.kind === 'toggle')
        .map((p) => ({ name: p.name, values: p.kind === 'choice' ? first(p.options, p.default) : first([false, true], p.default) }))
        // Layouts lead: they're what a person steps through.
        .sort((a, b) => Number(LAYOUT.test(b.name)) - Number(LAYOUT.test(a.name)));
    const start = Object.fromEntries(choices.map((c) => [c.name, c.values[0]]));

    if (choices.reduce((n, c) => n * c.values.length, 1) <= MOST) {
        return choices.reduce((looks, c) => looks.flatMap((look) => c.values.map((value) => ({ ...look, [c.name]: value }))), [{}]);
    }

    return [start, ...choices.flatMap((c) => c.values.slice(1).map((value) => ({ ...start, [c.name]: value })))].slice(0, MOST);
}

const first = (values, start) => (values.includes(start) ? [start, ...values.filter((v) => v !== start)] : values);

const PICTURE =
    'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><path fill="gray" fill-opacity=".18" d="M0 0h1200v900H0z"/></svg>');

/** Copy that stands in for a property until it has its own, by what the property is called. */
export function standIn(prop) {
    if (prop.kind === 'image') return PICTURE;
    if (prop.kind === 'link') return '#';
    if (prop.kind === 'items') return [0, 1, 2].map((i) => ({ _key: String(i), ...standIns(prop.item) }));
    if (prop.kind === 'rich') return '<p>A few paragraphs go here, with a <strong>word or two</strong> that matters.</p>';
    if (prop.kind !== 'text') return undefined;
    if (/alt$/i.test(prop.name)) return '';
    if (/button|cta|action/i.test(prop.name)) return 'A button';
    if (/eyebrow|label|by|author|role|name|date|price/i.test(prop.name)) return 'A few words';
    if (/heading|headline|title|question/i.test(prop.name)) return 'A heading goes here';

    return 'A sentence or two goes here, said the way you’d say it.';
}

export const standIns = (props) => Object.fromEntries(props.map((p) => [p.name, standIn(p)]).filter(([, value]) => value !== undefined));
