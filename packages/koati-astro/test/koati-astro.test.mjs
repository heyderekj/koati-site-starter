import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'astro';
import { looksOf, standIns } from '../looks.mjs';
import { mark, wrap } from '../marks.mjs';
import { listed, propsOf } from '../props.mjs';
import { plain, sanityPages } from '../sanity.mjs';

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
    assert.equal(asked.init.headers.Authorization, 'Bearer viewer');
    await assert.rejects(sanityPages({ projectId: 'evil.com/x' }).load({}), /isn’t a Sanity project/);
    assert.equal(plain({ asset: { _ref: 'file-x' } }, { projectId: 'a', dataset: 'b' }), undefined);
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

    assert.match(page, /<!--koati:sections page-home sections--><!--koati:section a1 story-->/);
    assert.match(page, /<h2[^>]* data-koati-prop="heading">Tom &amp; &quot;Ann&quot; &lt;3&#39;s<\/h2>/);
    assert.match(page, /As they put it: <!--koati:prop body-->It held\.<!--\/koati:prop-->/);
    assert.match(page, /<img src="\/a\.jpg" data-koati-prop-src="photo" alt="A bike" data-koati-prop-alt="photoAlt"/);
    assert.match(page, /<a href="\/next\?a=1&amp;b=2" data-koati-prop-href="href"/);
    assert.match(page, /<li[^>]* data-koati-prop="items\.i1\.title">One<\/li><li[^>]*><\/li>/);
    assert.doesNotMatch(page, /[\uE000-\uE002]|%EE%80/, 'What marks the words never reaches the page.');
    assert.equal(page.match(/console\.log/g).length, 1, 'A section’s script is there once.');
});

test('a section is left exactly as it is when marking it would change it', () => {
    const page = read('index.html');

    assert.match(page, /<!--koati:section b2 shouts-->\s*<h2>LOUD<\/h2><p title="Two%20words">Two words<\/p>/);
    assert.match(page, /<!--koati:section e5 onlyReal-->\s*<time>2026-12-23T00:00:00\.000Z<\/time>/);
    assert.doesNotMatch(page, /Not yet|No part for this|c3|d4/);
});

test('each part is listed, and drawn in every look it has', () => {
    const { parts } = JSON.parse(read('.well-known/koati-parts.json'));
    assert.deepEqual(parts.map((p) => p.part), ['onlyReal', 'shouts', 'story']);
    assert.deepEqual(parts[2].starts, { layout: 'narrow' });
    assert.equal(parts[2].drawn, '/.well-known/koati-parts/story');

    const drawn = read('.well-known/koati-parts/story/index.html');
    assert.deepEqual([...drawn.matchAll(/data-koati-look="([^"]+)"/g)].map((m) => JSON.parse(m[1].replaceAll('&quot;', '"'))), [{ layout: 'narrow' }, { layout: 'wide' }]);
    assert.match(drawn, /<meta name="robots" content="noindex">/);
    assert.match(drawn, /data-koati-prop="heading"[^>]*>What happened next/);
    assert.match(drawn, /rel="stylesheet"|<style>/);
});

test('a part that can’t be drawn with stand-in copy doesn’t stop the build', () => {
    assert.doesNotMatch(read('.well-known/koati-parts/onlyReal/index.html'), /data-koati-look/);
});
