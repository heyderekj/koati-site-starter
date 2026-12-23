/**
 * What a section's own file says it takes: the properties in its
 * `interface Props`, each as a kind Koati has a control for. The file is the
 * only place a limit is written, so there's nothing to keep in step with it.
 *
 * Koati reads a repository's parts the same way (`CodeComponents` in Koati),
 * so the two agree on what a part takes.
 */

/** Properties a section is placed with, never something a person fills. */
const NEVER = new Set(['class', 'className', 'id', 'style', 'children', 'as', 'tag']);

/**
 * @typedef {{ name: string, kind: 'text'|'link'|'image'|'choice'|'toggle'|'items'|'other', needed: boolean, options?: string[], item?: Prop[], default?: string|boolean }} Prop
 */

/** @returns {Prop[]} */
export function propsOf(code) {
    const clean = code
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(?<![:"'])\/\/[^\n]*/g, '')
        // A choice written one option a line is one type.
        .replace(/:\s*\n\s*\|/g, ': ')
        .replace(/\n\s*\|/g, ' |');
    const shapes = new Map([...clean.matchAll(/(?:interface|type)\s+(\w+)[^{=]*=?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map((m) => [m[1], members(m[2])]));
    const own = shapes.get('Props') ?? [...shapes].find(([name]) => name.endsWith('Props'))?.[1] ?? [];
    const starts = defaults(clean);

    return typed(own, shapes).map((prop) => (starts.has(prop.name) ? { ...prop, default: starts.get(prop.name) } : prop));
}

function members(body) {
    // A short one is written on one line: `interface Point { title: string; body?: string }`.
    return [...body.replace(/;(?![^{]*\})/g, ';\n').matchAll(/^\s*(?:readonly\s+)?['"]?([\w-]+)['"]?(\?)?\s*:\s*((?:[^;{}\n]|\{[^{}]*\})+)[;,]?\s*$/gm)].map((m) => ({ name: m[1], needed: !m[2], type: m[3].trim() }));
}

function typed(list, shapes, inside = false) {
    return list
        .filter((m) => !NEVER.has(m.name))
        .map(({ name, needed, type }) => {
            const options = [...type.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
            const of = type.match(/^(?:Array<(\w+)>|(\w+)\[\])$/);
            // Written in place: `items: { question: string; answer: string }[]`.
            const inPlace = type.match(/^(?:Array<)?\{([\s\S]*)\}(?:>|\[\])$/);
            const item = (of && shapes.get(of[1] ?? of[2])) || (inPlace && members(inPlace[1].replace(/[;,]/g, ';\n') + ';'));

            if (item && !inside) return { name, kind: 'items', needed, item: typed(item, shapes, true) };
            if (options.length > 1) return { name, kind: 'choice', needed, options };
            if (/^boolean\b/.test(type)) return { name, kind: 'toggle', needed };
            if (/ImageMetadata/.test(type) || (type.startsWith('string') && /^(image|img|photo|picture|src|cover|poster)$|(Image|Photo|Picture|Src)$/.test(name))) return { name, kind: 'image', needed };
            if (type.startsWith('string') && /^(href|url|link|to)$|(Href|Url|Link)$/.test(name)) return { name, kind: 'link', needed };

            return { name, kind: type.startsWith('string') ? 'text' : 'other', needed };
        });
}

/** What a property is when nobody sets it: `const { layout = 'split' } = Astro.props`. */
function defaults(code) {
    const taken = code.match(/(?:const|let)\s*\{([^}]*)\}\s*=\s*Astro\.props/)?.[1] ?? '';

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
