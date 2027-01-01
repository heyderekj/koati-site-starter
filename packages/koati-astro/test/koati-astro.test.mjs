import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'astro';
import { looksOf, standIns } from '../looks.mjs';
import { mark, wrap } from '../marks.mjs';
import { listed, partOf, propsOf } from '../props.mjs';
import { drawable, toHtml } from '../rich.mjs';
import { readPages as readPayload } from '../payload.mjs';
import { plain, sanityPages } from '../sanity.mjs';
import { ways } from '../screens.mjs';

const PART = `
interface Point { title: string; body?: string }
interface Props {
    heading: string; // the first thing read
    image?: string;
    href?: string;
    items: Point[];
    faq?: { question: string; answer: string }[];
    layout?: 'cards' | 'list';
    tone?:
        | 'base'
        | 'alt';
    wide?: boolean;
    size: number;
    class?: string;
}
const { heading, items = [], layout = 'list', wide = true } = Astro.props;
`;

test('a part’s own file says what it takes', () => {
    assert.deepEqual(listed(propsOf(PART)), {
        heading: 'text',
        'image?': 'image',
        'href?': 'link',
        items: [{ title: 'text', 'body?': 'text' }],
        'faq?': [{ question: 'text', answer: 'text' }],
        'layout?': ['cards', 'list'],
        'tone?': ['base', 'alt'],
        'wide?': 'toggle',
        size: 'other',
    });
    assert.deepEqual(propsOf(PART).filter((p) => p.default !== undefined).map((p) => [p.name, p.default]), [['layout', 'list'], ['wide', true]]);
});

test('copy only where a string can be saved, and a choice only when that’s all it is', () => {
    const code = "interface Props { heading: string | null, layout?: 'a, b' | 'c', onClose: () => void, tags: string[], cta: { label: string; look: 'solid' | 'quiet' }, groups: { title: string; links: { label: string }[] }[]; href: string | URL }";

    assert.deepEqual(listed(propsOf(code)), { heading: 'text', 'layout?': ['a, b', 'c'], onClose: 'other', tags: 'other', cta: 'other', groups: [{ title: 'text', links: 'other' }], href: 'link' });
});

test('formatted text is a kind of its own', () => {
    assert.deepEqual(listed(propsOf('interface Props { body: RichText; note?: RichText | undefined; more: RichText[]; items: { answer: RichText }[] }')), { body: 'rich', 'note?': 'rich', more: 'other', items: [{ answer: 'rich' }] });
});

const block = (children, more = {}) => ({ _type: 'block', children: children.map((one) => (typeof one === 'string' ? { _type: 'span', text: one } : { _type: 'span', ...one })), ...more });

test('Sanity’s formatted text is HTML, every word escaped and no link to a script', () => {
    const link = (href) => block([{ text: 'Go', marks: ['l'] }], { markDefs: [{ _key: 'l', _type: 'link', href }] });

    assert.equal(toHtml([block(['Why'], { style: 'h2' }), block(['It <b>holds</b> ', { text: 'a "lot"', marks: ['strong', 'em'] }, '\nand more'])]), '<h2>Why</h2><p>It &lt;b&gt;holds&lt;/b&gt; <strong><em>a &quot;lot&quot;</em></strong><br>and more</p>');
    assert.equal(toHtml([link('/a?b=1&c="d"')]), '<p><a href="/a?b=1&amp;c=&quot;d&quot;">Go</a></p>');
    for (const href of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', '//evil.test', undefined]) assert.equal(toHtml([link(href)]), '<p>Go</p>');
    assert.equal(toHtml([block(['Said'], { style: 'lead' }), block([{ text: 'noted', marks: ['footnote'] }]), block([''])]), '<p>Said</p><p>noted</p>', 'What it doesn’t know keeps its words.');
    assert.equal(toHtml([block(['a']), { _type: 'image', src: '/b.jpg', alt: 'A "bike"' }, { _type: 'embed' }]), '<p>a</p><img src="/b.jpg" alt="A &quot;bike&quot;" loading="lazy">');
});

test('it’s HTML by what the property is, not by what’s in it', () => {
    const props = propsOf('interface Props { body: RichText; heading: string; items: { answer: RichText }[] }');
    const at = { projectId: 'a', dataset: 'b' };
    const drawn = (values, sanity = true) => drawable(plain(values, at), props, sanity);

    assert.deepEqual(drawn({ body: [{ _type: 'embed', url: 'x' }], heading: 'a <b>' }), { body: undefined, heading: 'a <b>' });
    assert.equal(drawn({ body: [{ _type: 'image', asset: { _ref: 'image-c-1x1-png' } }] }).body, '<img src="https://cdn.sanity.io/images/a/b/c-1x1.png" alt="" loading="lazy">');
    assert.equal(drawn({ body: [block(['a']), { _type: 'image', alt: 'Bike', asset: { _ref: 'image-c-1x1-png' } }] }).body, '<p>a</p><img src="https://cdn.sanity.io/images/a/b/c-1x1.png" alt="Bike" loading="lazy">');
    assert.deepEqual(drawn({ items: [{ answer: [block(['Yes'])] }] }), { items: [{ answer: '<p>Yes</p>' }] });
    assert.equal(drawn({ body: 'a <b>' }).body, '<p>a &lt;b&gt;</p>', 'A string in Sanity is words.');
    assert.equal(drawn({ body: '<p>a</p>' }, false).body, '<p>a</p>', 'In a file it’s the HTML it says.');
});

test('lists open and close where they should, one inside another too', () => {
    const item = (words, listItem = 'bullet', level = 1) => block([words], { listItem, level });

    assert.equal(
        toHtml([item('a'), item('b'), item('b1', 'number', 2), item('b2', 'number', 2), item('c'), item('1', 'number'), block(['After'])]),
        '<ul><li>a</li><li>b<ol><li>b1</li><li>b2</li></ol></li><li>c</li></ul><ol><li>1</li></ol><p>After</p>',
    );
    assert.equal(toHtml([item('deep', 'bullet', 3), item('up')]), '<ul><li>deep</li><li>up</li></ul>');
});

test('pages in Payload: published ones, their blocks as sections and formatted text as blocks', async (t) => {
    const text = (says, format = 0) => ({ type: 'text', text: says, format });
    const photo = { id: 4, url: '/api/media/file/a.png', mimeType: 'image/png', alt: 'A dot' };
    const item = (...children) => ({ type: 'listitem', children });
    const body = { root: { type: 'root', children: [
        { type: 'heading', tag: 'h3', children: [text('A <b>')] },
        { type: 'paragraph', children: [text('Hello '), text('you', 3), { type: 'linebreak' }, { type: 'link', fields: { url: '/about' }, children: [text('there')] }, { type: 'link', fields: { linkType: 'internal', url: 'https://', doc: { value: { id: 1 } } }, children: [text('.')] }] },
        { type: 'list', listType: 'bullet', children: [item(text('One')), item({ type: 'list', listType: 'number', children: [item(text('Deep'))] })] },
        { type: 'upload', value: photo },
    ] } };
    let asked;
    t.mock.method(globalThis, 'fetch', async (url, init) => ((asked = { url: String(url), init }), Response.json({ docs: [
        { id: 1, slug: 'home', title: 'Home', _status: 'published', tags: [], layout: [{ id: 'a', blockType: 'sideBySide', blockName: null, heading: 'Side', image: photo, button: { label: null, href: null, newTab: false }, by: { id: 7, email: 'kim@example.com' }, also: [{ id: 8, email: 'lee@example.com', updatedAt: '2026-01-01' }], items: [{ id: 'i', title: 'T' }] }, { id: 'b', blockType: 'text', body }] },
        { id: 2, slug: 'draft', _status: 'draft' },
    ] })));
    const [page, ...rest] = await readPayload({ url: 'https://cms.example/api/', apiKey: 'k' });

    assert.equal(rest.length, 0);
    assert.match(asked.url, /^https:\/\/cms\.example\/api\/pages\?.*at=\d+/);
    assert.equal(asked.init.headers.Authorization, 'users API-Key k');
    assert.deepEqual([page.id, page.data.list, page.data.document], ['index', 'layout', 'payload/pages/1']);
    assert.deepEqual(page.data.sections[0], { _type: 'sideBySide', _key: 'a', heading: 'Side', image: 'https://cms.example/api/media/file/a.png', imageAlt: 'A dot', button: undefined, by: undefined, also: undefined, items: [{ _key: 'i', title: 'T' }] });
    assert.equal(
        toHtml(page.data.sections[1].body),
        '<h3>A &lt;b&gt;</h3><p>Hello <strong><em>you</em></strong><br><a href="/about">there</a>.</p><ul><li>One<ol><li>Deep</li></ol></li></ul><img src="https://cms.example/api/media/file/a.png" alt="A dot" loading="lazy">',
    );
});

test('Next.js reads the same files: one changed here is copied there', () => {
    for (const file of ['looks.mjs', 'pages.mjs', 'payload.mjs', 'props.mjs', 'rich.d.ts', 'rich.mjs', 'sanity.mjs']) {
        const [here, there] = ['..', '../../../next/packages/koati-next'].map((at) => readFileSync(new URL(`${at}/${file}`, import.meta.url), 'utf8'));
        assert.equal(there, here, `cp packages/koati-astro/${file} next/packages/koati-next/`);
    }
    const code = "interface Props { heading: string; layout?: 'left' | 'right'; wide?: boolean }\nexport default function RiderQuote({ heading, layout = 'right', wide = true }: Props) {";
    assert.deepEqual([partOf('RiderQuote.tsx'), ...propsOf(code).map((p) => p.default)], ['riderQuote', undefined, 'right', true]);
});

test('no two files are one on a Mac', () => {
    const files = readdirSync(new URL('..', import.meta.url)).map((file) => file.toLowerCase());

    assert.equal(new Set(files).size, files.length);
});

test('every look, the one it starts in first, and never a wall of them', () => {
    assert.deepEqual(looksOf(propsOf(PART)).slice(0, 3), [
        { layout: 'list', tone: 'base', wide: true },
        { layout: 'list', tone: 'base', wide: false },
        { layout: 'list', tone: 'alt', wide: true },
    ]);
    const many = ['a', 'b', 'c'].map((name) => ({ name, kind: 'choice', options: ['1', '2', '3', '4', '5'] }));
    assert.equal(looksOf(many).length, 13);
    assert.deepEqual(looksOf([]), [{}]);
});

test('stand-in copy fits what the property is', () => {
    const { heading, href, items, size } = standIns(propsOf(PART));
    assert.deepEqual([heading, href, items.length, items[0].title, size], ['A heading goes here', '#', 3, 'A heading goes here', undefined]);
});

test('only words shown as they were written are marked', () => {
    const { wrapped, words } = wrap({ heading: 'Loud', body: 'Two words' }, propsOf('interface Props { heading: string; body: string }'));
    const draw = (v) => `<h2>${v.heading.toUpperCase()}</h2><title>${v.body} | Us</title><p>${v.body}</p>`;

    assert.equal(mark(draw({ heading: 'Loud', body: 'Two words' }), draw(wrapped), words), '<h2>LOUD</h2><title>Two words | Us</title><p data-koati-prop="body">Two words</p>');
});

test('Sanity’s documents become the pages, with pictures as addresses', async (t) => {
    const document = {
        _id: 'page-1',
        _type: 'page',
        slug: { _type: 'slug', current: '/about/' },
        heading: { _type: 'smartString', staticValue: 'About us' },
        sections: [{ _key: 'a', _type: 'story', photo: { _type: 'image', asset: { _ref: 'image-abc-800x600-jpg' } }, note: null }],
    };
    let asked;
    t.mock.method(globalThis, 'fetch', async (url, init) => ((asked = { url: String(url), init }), Response.json({ result: [document, { _id: 'h', slug: { current: 'home' } }] })));
    const store = new Map();
    await sanityPages({ projectId: 'abc123', token: 'viewer' }).load({
        store: { clear: () => store.clear(), set: (page) => store.set(page.id, page.data) },
        parseData: async ({ data }) => data,
        generateDigest: () => 'd',
    });

    assert.deepEqual([...store.keys()], ['about', 'index']);
    assert.equal(store.get('about').heading, 'About us');
    assert.equal(store.get('about').document, 'page-1');
    assert.deepEqual(store.get('about').sections[0], { _key: 'a', _type: 'story', photo: 'https://cdn.sanity.io/images/abc123/production/abc-800x600.jpg', note: undefined });
    assert.match(asked.url, /^https:\/\/abc123\.api\.sanity\.io\/.*perspective=published/);
    // Next.js would give the last build's answer to the same address.
    assert.match(asked.url, /%24at=\d+/);
    assert.equal(asked.init.headers.Authorization, 'Bearer viewer');
    await assert.rejects(sanityPages({ projectId: 'evil.com/x' }).load({}), /isn’t a Sanity project/);
    assert.equal(plain({ asset: { _ref: 'file-x' } }, { projectId: 'a', dataset: 'b' }), undefined);
    assert.equal(plain({ _type: 'image', crop: {} }, { projectId: 'a', dataset: 'b' }), undefined, 'A picture taken off in the Studio.');
});

test('a page in Sanity without an address is left off, and two never share one', async (t) => {
    const said = [];
    const load = async (...documents) => {
        t.mock.method(globalThis, 'fetch', async () => Response.json({ result: documents }));
        const kept = [];
        await sanityPages({ projectId: 'abc123' }).load({ store: { clear() {}, set: (page) => kept.push(page.id) }, parseData: async ({ data }) => data, generateDigest: () => 'd', logger: { warn: (words) => said.push(words) } });

        return kept;
    };

    assert.deepEqual(await load({ _id: 'a', slug: { current: 'about' } }, { _id: 'b', title: 'Half made' }), ['about']);
    assert.match(said[0], /“Half made” has no slug/);
    await assert.rejects(load({ _id: 'a', slug: { current: 'home' } }, { _id: 'b', slug: { current: '/' } }), /same address, the front page: a and b/);
});

let out;
const read = (file) => readFileSync(join(out, file), 'utf8');

before(async () => {
    out = mkdtempSync(join(tmpdir(), 'koati-astro-'));
    await build({ root: fileURLToPath(new URL('./site', import.meta.url)), outDir: out, logLevel: 'silent' });
});
after(() => rmSync(out, { recursive: true, force: true }));

test('a page says where each section is and which element shows what', () => {
    const page = read('index.html');

    assert.match(page, /<!--koati:sections %C3%BCber\/uns sections--><!--koati:section a1 story-->/);
    assert.match(page, /<h2[^>]* data-koati-prop="heading">Tom &amp; &quot;Ann&quot; &lt;3&#39;s<\/h2>/);
    assert.match(page, /<div[^>]* data-koati-prop="story"><p>It &amp; <strong>that<\/strong><\/p><ul><li>One<\/li><\/ul><\/div>/);
    assert.match(page, /As they put it: <!--koati:prop body-->It held\.<!--\/koati:prop-->/);
    assert.match(page, /<img src="\/a\.jpg" data-koati-prop-src="photo" alt="A bike" data-koati-prop-alt="photoAlt"/);
    assert.match(page, /<a href="\/next\?a=1&amp;b=2" data-koati-prop-href="href"/);
    assert.match(page, /<li[^>]* data-koati-prop="items\.i1\.title">One<\/li><li[^>]*><\/li>/);
    assert.doesNotMatch(page, /[\uE000-\uE002]|%EE%80/, 'What marks the words never reaches the page.');
    assert.equal(page.match(/console\.log/g).length, 1, 'A section’s script is there once.');
});

test('marks are on what holds the words, and on the copy of a section that reads its own link', () => {
    const page = read('index.html');

    assert.match(page, /<!--koati:section 5 linked-->/, 'Without a key, a section is its place in the list, hidden ones counted.');
    assert.match(page, /<h2[^>]* data-koati-prop="heading">Read more/);
    assert.match(page, /<br><!--koati:prop note-->It folds<!--\/koati:prop-->/);
    assert.match(page, /<img src="\/i\.svg" data-koati-prop-src="icon" alt="">\s*<!--koati:prop note-->/);
    assert.match(page, /<!--koati:section l%C3%B6sung%20nr%2E%201 story-->/);
    assert.match(page, /data-koati-prop="items\.a%20b%2Ec\.title">Any letters/);
});

test('a section with a layout of its own on a screen, or hidden there, is drawn once for each way it is', () => {
    const page = read('index.html');
    const at = (key) => page.split(`<!--koati:section ${key} pair-->`)[1].split('<!--/koati:section-->')[0].trim();

    assert.match(at('p1'), /^<div data-koati-on="desktop" style="display:contents">\s*<h2 class="wide" data-rest="slot" data-koati-prop="heading">Same on two<\/h2>\s*<\/div>\s*<div data-koati-on="mobile" style="display:contents">\s*<h2 class="narrow" data-rest="slot" data-koati-prop="heading">Same on two<\/h2>\s*<\/div>$/);
    assert.match(at('p2'), /^<div data-koati-on="tablet mobile"[^>]*>\s*<h2[^>]*>Only small<\/h2>\s*<\/div>$/);
    assert.match(at('p3'), /^<h2 class="wide" data-rest="slot"[^>]*>Says nothing new<\/h2>$/, 'The same everywhere, it’s drawn as any other is.');
    assert.equal(page.match(/max-width:767\.98px/g).length, 1);
});

test('a screen takes what it doesn’t say from the next one up', () => {
    const props = propsOf("interface Props { layout?: 'a' | 'b' | 'c'; tone?: 'x' | 'y'; onMobile?: string }");
    const on = (section) => ways(section, props).map(({ on, values }) => [on, values.layout]);

    assert.deepEqual(on({ layout: 'a', layoutOnTablet: 'b' }), [['desktop', 'a'], ['tablet mobile', 'b']]);
    assert.deepEqual(on({ layout: 'a', layoutOnTablet: 'b', layoutOnMobile: 'a' }), [['desktop mobile', 'a'], ['tablet', 'b']]);
    assert.deepEqual(on({ hidden: true }), []);
    assert.deepEqual(ways({ onMobile: 'hidden', toneOnMobile: 'y' }, props), [{ on: null, values: { onMobile: 'hidden', toneOnMobile: 'y' } }], 'A property the section has itself is its own.');
});

test('a section is left exactly as it is when marking it would change it', () => {
    const page = read('index.html');

    assert.match(page, /<!--koati:section b2 shouts-->\s*<h2>LOUD<\/h2><p title="Two%20words">Two words<\/p>/);
    assert.match(page, /<!--koati:section e5 onlyReal-->\s*<time>2026-12-23T00:00:00\.000Z<\/time>/);
    assert.doesNotMatch(page, /Not yet|No part for this|c3|d4/);
});

test('each part is listed, and drawn in every look it has', () => {
    const { parts } = JSON.parse(read('.well-known/koati-parts.json'));
    assert.deepEqual(parts.map((p) => p.part), ['linked', 'onlyReal', 'pair', 'shouts', 'story']);
    assert.deepEqual(parts[4].starts, { layout: 'narrow' });
    assert.equal(parts[4].drawn, '/.well-known/koati-parts/story');

    const drawn = read('.well-known/koati-parts/story/index.html');
    assert.deepEqual([...drawn.matchAll(/data-koati-look="([^"]+)"/g)].map((m) => JSON.parse(m[1].replaceAll('&quot;', '"'))), [{ layout: 'narrow' }, { layout: 'wide' }]);
    assert.match(drawn, /<meta name="robots" content="noindex">/);
    assert.match(drawn, /data-koati-prop="story"[^>]*><p>A few paragraphs/);
    assert.match(drawn, /data-koati-prop="heading"[^>]*>What happened next/);
    assert.match(drawn, /rel="stylesheet"|<style>/);
});

test('a part that can’t be drawn with stand-in copy doesn’t stop the build', () => {
    assert.doesNotMatch(read('.well-known/koati-parts/onlyReal/index.html'), /data-koati-look/);
});
