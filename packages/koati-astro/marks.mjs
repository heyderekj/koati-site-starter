/**
 * Which element shows which property, without the section having to say.
 *
 * A section is drawn twice: as it is, and with each property's value wrapped
 * in characters no font draws. Where a wrapped value comes out is where the
 * property shows, so that element gets `data-koati-prop="heading"`. The
 * second drawing is only used when it's the first one exactly, marks aside:
 * a section that cuts, counts or rewrites its copy is left unmarked rather
 * than drawn differently.
 */
const [OPEN, MID, CLOSE] = ['\uE000', '\uE001', '\uE002'];

const MARK = new RegExp(`${OPEN}([\\w.-]+)${MID}([^${OPEN}${CLOSE}]*)${CLOSE}`, 'g');
const TAG = `<[a-zA-Z](?:"[^"]*"|'[^']*'|[^'">])*`;
const TOKENS = new RegExp(`<!--[\\s\\S]*?-->|<(script|style|textarea|title)\\b[\\s\\S]*?</\\1>|</?[a-zA-Z](?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+|<`, 'g');
const ENTITIES = { amp: '&', '#38': '&', lt: '<', gt: '>', quot: '"', '#34': '"', '#39': "'" };

/** A script Astro adds once a page, with the first drawing of whatever needs it. */
const ONCE = /<script type="module"[^>]*>[\s\S]*?<\/script>/g;

/**
 * The same properties with every value a person fills wrapped, and what each
 * one said, by its path (`heading`, `items.0.title`).
 */
export function wrap(values, props, path = '', words = {}) {
    const wrapped = Object.fromEntries(
        Object.entries(values).map(([name, value]) => {
            const prop = props.find((p) => p.name === name);
            if (prop?.kind === 'items' && Array.isArray(value)) return [name, value.map((one, i) => wrap(one, prop.item, `${path}${name}.${one._key ?? one.key ?? i}.`, words).wrapped)];
            if (!['text', 'link', 'image'].includes(prop?.kind) || typeof value !== 'string' || value === '') return [name, value];
            words[path + name] = value;

            return [name, OPEN + path + name + MID + value + CLOSE];
        }),
    );

    return { wrapped, words };
}

export const unwrap = (html) => html.replace(new RegExp(`${OPEN}[\\w.-]+${MID}|${CLOSE}`, 'g'), '');

/** The section as it is, with its marks on when they change nothing else. */
export function mark(plain, wrapped, words) {
    const once = plain.match(ONCE) ?? [];
    if (unwrap(wrapped) === plain) return place(wrapped, words);
    if (once.length && unwrap(wrapped) === plain.replace(ONCE, '')) return place(wrapped, words) + once.join('');

    return plain;
}

function place(html, words) {
    // Only where it shows what was written: a heading put in capitals isn't words anybody can edit there.
    const shows = (path, shown) => words[path] === shown.replace(/&(amp|lt|gt|quot|#38|#39|#34);/g, (entity, name) => ENTITIES[name]);

    return html
        // All the words in an element: the element shows the property.
        .replace(new RegExp(`(${TAG})>(\\s*)${MARK.source}(\\s*)(?=</)`, 'g'), (all, tag, before, path, shown, after) =>
            shows(path, shown) && !tag.includes(' data-koati-prop=') ? `${tag} data-koati-prop="${path}">${before}${shown}${after}` : all,
        )
        .replace(TOKENS, (token, raw) => {
            if (raw || token.startsWith('<!--')) return unwrap(token);
            // An address or a description: the attribute shows it.
            if (token.startsWith('<') && token.length > 1) {
                return unwrap(token.replace(new RegExp(`\\s([\\w:-]+)="${MARK.source}"`, 'g'), (all, name, path, shown) => (shows(path, shown) ? ` ${name}="${shown}" data-koati-prop-${name}="${path}"` : all)));
            }

            return unwrap(token.replace(MARK, (all, path, shown) => (shows(path, shown) ? `<!--koati:prop ${path}-->${shown}<!--/koati:prop-->` : all)));
        });
}
