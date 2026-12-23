/**
 * Formatted text as Sanity keeps it (Portable Text), as the HTML a section
 * draws with `set:html`. Every word is escaped, and a link goes only where a
 * link may. A block or a mark of the site's own that isn't known here is
 * named in the build: its words show, and what's special about it doesn't.
 */
const STYLES = { normal: 'p', h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h5', h6: 'h6', blockquote: 'blockquote' };
const MARKS = { strong: 'strong', em: 'em', underline: 'u', 'strike-through': 's', code: 'code' };
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

const escaped = (words) => String(words ?? '').replace(/[&<>"]/g, (one) => ENTITIES[one]);

export const isBlocks = (value) => Array.isArray(value) && value.some((one) => one?._type === 'block');

/**
 * What a part takes, with each property that's formatted copy as HTML. A
 * string from Sanity is words; one from a file is the HTML it says.
 */
export function drawable(values, props, sanity) {
    return Object.fromEntries(
        Object.entries(values).map(([name, value]) => {
            const prop = props.find((one) => one.name === name);
            if (prop?.kind === 'items' && Array.isArray(value)) return [name, value.map((item) => (item && typeof item === 'object' ? drawable(item, prop.item, sanity) : item))];
            if (prop?.kind !== 'rich') return [name, value];
            if (Array.isArray(value)) return [name, toHtml(value) || undefined];

            return [name, sanity && typeof value === 'string' && value ? `<p>${escaped(value)}</p>` : value];
        }),
    );
}

/** A picture among the blocks is its address, or has it as `src`. */
export function toHtml(blocks) {
    let html = '';
    /** The lists that are open, outermost first. */
    const open = [];
    const close = (to) => {
        while (open.length > to) html += `</li></${open.pop()}>`;
    };
    for (const block of blocks) {
        if (block?._type !== 'block') {
            close(0);
            const src = typeof block === 'string' ? block : block?.src;
            if (src) html += `<img src="${escaped(src)}" alt="${escaped(block.alt)}" loading="lazy">`;
            else console.warn(`[koati-astro] “${block?._type}” in formatted text isn’t something this site draws. It’s left out.`);
            continue;
        }
        const words = spans(block);
        if (!block.listItem) {
            close(0);
            const tag = STYLES[block.style ?? 'normal'] ?? 'p';
            if (words) html += `<${tag}>${words}</${tag}>`;
            continue;
        }
        const tag = block.listItem === 'number' ? 'ol' : 'ul';
        // Never more than one deeper than the item it's under: a list inside a list needs an item to be in.
        const level = Math.min(Math.max(1, Number(block.level) || 1), open.length + 1);
        close(level);
        if (open.length === level && open[level - 1] !== tag) close(level - 1);
        if (open.length === level) html += '</li><li>';
        else {
            open.push(tag);
            html += `<${tag}><li>`;
        }
        html += words;
    }
    close(0);

    return html;
}

function spans(block) {
    const links = new Map((block.markDefs ?? []).map((def) => [def._key, def]));

    return (block.children ?? [])
        .filter((span) => typeof span?.text === 'string')
        .map((span) =>
            [...(span.marks ?? [])].reverse().reduce((inside, mark) => {
                if (MARKS[mark]) return `<${MARKS[mark]}>${inside}</${MARKS[mark]}>`;
                const href = links.get(mark)?.href;

                return typeof href === 'string' && goes(href) ? `<a href="${escaped(href)}">${inside}</a>` : inside;
            }, escaped(span.text).replace(/\n/g, '<br>')),
        )
        .join('');
}

/** An address, a page of this site, a section, an email or a phone number: never a script. */
const goes = (href) => /^(?:https?:\/\/|mailto:|tel:|#|\?|\/(?!\/))/i.test(href.trim());
