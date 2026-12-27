/**
 * What a section's own file says it takes: the properties in its
 * `interface Props`, each as a kind Koati has a control for. The file is the
 * only place a limit is written, so there's nothing to keep in step with it.
 *
 * Koati reads a repository's parts the same way (`CodeComponents` in Koati),
 * so the two agree on what a part takes.
 */

import { basename, extname } from 'node:path';

/** `RiderQuote.astro`, or `RiderQuote.tsx` in React, is `riderQuote`: what a section of it is called in a page, and its `_type` in Sanity. */
export const partOf = (file) => basename(file, extname(file)).replace(/^[A-Z]+(?=[A-Z][a-z]|$)|^[A-Z]/, (start) => start.toLowerCase());

/** Properties a section is placed with, never something a person fills. */
const NEVER = new Set(['class', 'className', 'id', 'style', 'children', 'as', 'tag']);

/**
 * @typedef {{ name: string, kind: 'text'|'rich'|'link'|'image'|'choice'|'toggle'|'items'|'other', needed: boolean, options?: string[], item?: Prop[], default?: string|boolean }} Prop
 */

/** @returns {Prop[]} */
export function propsOf(code) {
    const clean = code
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(?<![:"'])\/\/[^\n]*/g, '')
        // A choice written one option a line is one type.
        .replace(/:\s*\n\s*\|/g, ': ')
        .replace(/\n\s*\|/g, ' |');
    const shapes = new Map([...clean.matchAll(/(?:interface|type)\s+(\w+)[^{=;]*=?\s*\{/g)].map((m) => [m[1], members(clean.slice(m.index + m[0].length))]));
    const own = shapes.get('Props') ?? [...shapes].find(([name]) => name.endsWith('Props'))?.[1] ?? [];
    const starts = defaults(clean);

    return typed(own, shapes).map((prop) => (starts.has(prop.name) ? { ...prop, default: starts.get(prop.name) } : prop));
}

/**
 * What a shape holds, from after its `{` to the `}` that closes it. Each ends
 * at a line, a `;` or a `,` that isn't inside something else, so a short
 * shape on one line and a list inside a list are both read.
 */
function members(body) {
    const found = [''];
    let depth = 0;
    // Words in quotes are one piece, and an arrow doesn't close anything.
    for (const [piece] of body.matchAll(/'[^']*'|"[^"]*"|=>|[\s\S]/g)) {
        depth += '{(<['.includes(piece) ? 1 : '})>]'.includes(piece) ? -1 : 0;
        if (depth < 0) break;
        if (depth === 0 && ';,\n'.includes(piece)) found.push('');
        else found[found.length - 1] += piece;
    }

    return found
        .map((member) => member.match(/^\s*(?:readonly\s+)?['"]?([\w-]+)['"]?(\?)?\s*:\s*([\s\S]+?)\s*$/))
        .filter(Boolean)
        .map((m) => ({ name: m[1], needed: !m[2], type: m[3] }));
}

const CHOICE = /^(?:'[^']+'|"[^"]+"|undefined|null)(?:\s*\|\s*(?:'[^']+'|"[^"]+"|undefined|null))+$/;

function typed(list, shapes, inside = false) {
    return list
        .filter((m) => !NEVER.has(m.name))
        .map(({ name, needed, type }) => {
            // Only a choice when that's all it is, and only copy when a string can be saved there: not in `string[]`.
            const options = CHOICE.test(type) ? [...type.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]) : [];
            const string = !/^[{(]|^\w+</.test(type) && type.split('|').some((one) => one.trim() === 'string');
            const of = type.match(/^(?:Array<(\w+)>|(\w+)\[\])$/);
            // Written in place: `items: { question: string; answer: string }[]`.
            const inPlace = type.match(/^(?:Array<\s*)?\{([\s\S]*\})\s*(?:>|\[\])$/);
            const item = (of && shapes.get(of[1] ?? of[2])) || (inPlace && members(inPlace[1]));

            if (item && !inside) return { name, kind: 'items', needed, item: typed(item, shapes, true) };
            if (options.length > 1) return { name, kind: 'choice', needed, options };
            if (/^RichText\b(?!\s*\[)/.test(type)) return { name, kind: 'rich', needed };
            if (/^boolean\b/.test(type)) return { name, kind: 'toggle', needed };
            if (/ImageMetadata/.test(type) || (string && /^(image|img|photo|picture|src|cover|poster)$|(Image|Photo|Picture|Src)$/.test(name))) return { name, kind: 'image', needed };
            if (string && /^(href|url|link|to)$|(Href|Url|Link)$/.test(name)) return { name, kind: 'link', needed };

            return { name, kind: string ? 'text' : 'other', needed };
        });
}

/** What a property is when nobody sets it: `const { layout = 'split' } = Astro.props`, or `({ layout = 'split' }: Props)` in React. */
function defaults(code) {
    const taken = (code.match(/(?:const|let)\s*\{([^}]*)\}\s*=\s*(?:Astro\.)?props\b/) ?? code.match(/\(\s*\{([^}]*)\}\s*:\s*\w*Props\b/))?.[1] ?? '';

    return new Map([...taken.matchAll(/(\w+)\s*(?::\s*\w+\s*)?=\s*(?:'([^']*)'|"([^"]*)"|(true|false))/g)].map((m) => [m[1], m[4] ? m[4] === 'true' : (m[2] ?? m[3])]));
}

/**
 * The properties as Koati reads them from a list: `{"heading": "text",
 * "layout?": ["split", "stacked"], "items": [{"title": "text"}]}`.
 */
export function listed(props) {
    return Object.fromEntries(
        props.map((p) => [p.needed ? p.name : `${p.name}?`, p.kind === 'choice' ? p.options : p.kind === 'items' ? [listed(p.item)] : p.kind]),
    );
}
