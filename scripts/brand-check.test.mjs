// `npm test`: the brand check against small sites made for each case.
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { breaks, checkRepository, frontmatter, rgbOf } from './brand-check.mjs';

const starter = fileURLToPath(new URL('..', import.meta.url));
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const RULES = [
    { id: 'colours', kind: 'kit_colours', reach: 'all', says: "The site: only the kit's colors" },
    { id: 'type', kind: 'kit_type', reach: 'all', says: "The site: only the kit's type" },
    { id: 'never', kind: 'never', words: ['artisanal'], reach: 'all', says: 'All copy: never “artisanal”' },
    { id: 'buttons', kind: 'max_chars', value: 20, reach: 'kind', element_kind: 'Button', says: 'Buttons: at most 20 characters' },
    { id: 'bang', kind: 'no_exclamation', reach: 'all', says: 'All copy: no exclamation points' },
    { id: 'lines', kind: 'max_lines', value: 2, width: 'phone', reach: 'kind', element_kind: 'Heading', says: 'Headings: at most 2 lines at phone width' },
];

/** The starter, with these files written over it. Its own sections are only there when its own list of parts is. */
function site(files = {}, rules = RULES) {
    const dir = mkdtempSync(join(tmpdir(), 'brand-check-'));
    made.push(dir);
    cpSync(starter, dir, { recursive: true, filter: (src) => !/node_modules|\.git$|[\\/]dist/.test(src) });
    writeFileSync(join(dir, 'brand/rules.json'), JSON.stringify({ agreed: '2026-11-27', rules }));
    if (files['brand/parts.json']) rmSync(join(dir, 'src/components/sections'), { recursive: true });
    for (const [file, text] of Object.entries(files)) {
        if (text === null) {
            rmSync(join(dir, file), { force: true });
            continue;
        }
        mkdirSync(dirname(join(dir, file)), { recursive: true });
        writeFileSync(join(dir, file), text);
    }
    return checkRepository(dir);
}

const whats = (result) => result.problems.map((p) => `${p.file}:${p.line} ${p.what}`);

test('the starter keeps to its own brand, with every rule on', () => {
    const result = site();
    assert.deepEqual(whats(result), []);
    assert.equal(result.live, 1, 'the line rule is left to the live page');
});

test('a color the kit has not got fails, with the closest one named', () => {
    const result = site({
        'src/layouts/Hero.astro': ['---', "const shade = '#e85d2a';", '---', '<style>', '  .hero { color: #E85D2A; background: var(--paper); }', '  .rule { border: 1px solid tomato; }', '</style>', '<p style="color: rgb(22 32 27)">ok</p>', ''].join('\n'),
    });
    assert.deepEqual(whats(result), [
        'src/layouts/Hero.astro:5 color: #E85D2A',
        'src/layouts/Hero.astro:6 border: 1px solid tomato',
        "src/layouts/Hero.astro:2 '#e85d2a'",
    ]);
    assert.match(result.problems[0].why, /Closest: Accent \(#e8572a\), var\(--accent\)/);
    assert.deepEqual(result.notes.map((n) => `${n.line} ${n.what}`), ['8 color: rgb(22 32 27)'], 'a kit color written out is worth a look, not a failure');
});

test('Tailwind’s classes are read, on a site that has it', () => {
    const page = [
        '<div class="bg-gray-100 hover:text-blue-600/50 text-[#3b82f6] text-[#16201b] w-[40px] bg-[var(--accent)]">',
        '<p class="text-red-500 shadow-[0_1px_2px_#0e141e] font-[450] font-[\'Comic_Sans_MS\'] font-[var(--font)]">',
        '',
    ].join('\n');
    const files = {
        'src/layouts/Hero.astro': page,
        'src/styles/extra.css': '@theme { --color-red-500: var(--accent); }\n.a { @apply bg-zinc-50; }\n',
    };

    assert.deepEqual(whats(site(files)), []);
    assert.deepEqual(whats(site({ ...files, 'package.json': JSON.stringify({ dependencies: { '@nocodesupplyco/mast-astro': '1' }, devDependencies: { '@tailwindcss/vite': '4' } }) })).sort(), [
        'src/layouts/Hero.astro:1 bg-gray-100',
        'src/layouts/Hero.astro:1 text-[#3b82f6]',
        'src/layouts/Hero.astro:1 text-blue-600',
        "src/layouts/Hero.astro:2 font-['Comic_Sans_MS']",
        'src/layouts/Hero.astro:2 shadow-[0_1px_2px_#0e141e]',
        'src/styles/extra.css:2 bg-zinc-50',
    ]);
});

test('without the rule, colors and type are not checked', () => {
    const result = site({ 'src/styles/extra.css': 'a { color: hotpink; font-family: "Comic Sans MS"; }\n' }, RULES.filter((r) => !r.kind.startsWith('kit_')));
    assert.deepEqual(whats(result), []);
});

test('a typeface the kit has not got fails; the kit’s with a fallback passes', () => {
    const result = site({
        'src/styles/extra.css': [
            'h2 { font-family: system-ui, sans-serif; }',
            'h3 { font-family: "Comic Sans MS", cursive; }',
            'code { font: 600 0.9rem/1.4 monospace; }',
            'p { font-family: var(--font); font: inherit; }',
            '@import url("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600&display=swap");',
            '',
        ].join('\n'),
    });
    assert.deepEqual(whats(result), [
        'src/styles/extra.css:2 font-family: "Comic Sans MS", cursive',
        'src/styles/extra.css:3 font: 600 0.9rem/1.4 monospace',
        'src/styles/extra.css:5 Loads Bricolage Grotesque',
    ]);

    const loaded = site({ 'src/layouts/Fonts.astro': '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400&family=Bricolage+Grotesque" rel="stylesheet" />\n' });
    assert.deepEqual(whats(loaded), ['src/layouts/Fonts.astro:1 Loads Inter', 'src/layouts/Fonts.astro:1 Loads Bricolage Grotesque']);
});

test('the words on a page, by the part they are', () => {
    const page = ['---', 'title: Weekend box', 'description: Boxes!', 'heading: "Fresh, every weekend"', 'lede: >', '  Fruit and bread', '  from people nearby.', 'cta:', '    label: Order your artisanal weekend box', '    href: /order', '---', '', '# Why it works!', '', 'We bake it', 'on Friday.', '', '- Artisanal loaves', ''].join('\n');
    const result = site({ 'src/content/pages/index.md': page });
    assert.deepEqual(
        result.problems.map((p) => `${p.line} ${p.what} | ${p.why}`),
        [
            '9 Button label: “Order your artisanal weekend box” | Uses “artisanal”. All copy: never “artisanal”.',
            '9 Button label: “Order your artisanal weekend box” | 32 characters. Buttons: at most 20 characters.',
            '13 a heading: “Why it works!” | Has an exclamation point. All copy: no exclamation points.',
            '18 a list item: “Artisanal loaves” | Uses “artisanal”. All copy: never “artisanal”.',
        ],
        'the description is not on the page, and the button rule reaches only the button',
    );
});

test('the words in a page’s sections, every one of them', () => {
    const page = ['---', 'title: Us', 'sections:', '    - part: points', '      heading: Our artisanal bread', '      items:', '          - title: Rye', '            body: Buy it!', '    - part: invite', '      button: Come and say hello to all of us', '      href: /artisanal', '---', ''].join('\n');

    assert.deepEqual(whats(site({ 'src/content/pages/index.md': page })), [
        'src/content/pages/index.md:5 A section\'s heading: “Our artisanal bread”',
        'src/content/pages/index.md:8 A section\'s body: “Buy it!”',
        'src/content/pages/index.md:10 A section\'s button: “Come and say hello to all of us”',
    ]);
});

test('what a section takes says which of its words are copy', () => {
    const part = ['---', 'interface Props { note: string; tags?: string[]; photoUrl?: string; look?: \'loud!\' | \'calm\' }', 'const { note, tags = [] } = Astro.props;', '---', '<p>{note}</p>{tags.map((tag) => <b>{tag}</b>)}', ''].join('\n');
    const page = ['---', 'title: Us', 'sections:', '    - key: artisanal', '      part: tagged', '      note: Quiet', '      photoUrl: https://example.com/artisanal!', '      look: loud!', '      tags:', '          - Our artisanal bread', '          - https://example.com/artisanal', '      madeUp: artisanal', '---', ''].join('\n');
    const list = JSON.stringify({ parts: [{ name: 'Tagged', file: 'src/components/sections/Tagged.astro', use: 'x' }] });

    assert.deepEqual(whats(site({ 'brand/parts.json': list, 'src/components/sections/Tagged.astro': part, 'src/content/pages/index.md': page })).filter((what) => what.includes('pages/')), [
        'src/content/pages/index.md:10 One of a section\'s tags: “Our artisanal bread”',
    ]);
});

test('tokens.css has to say what tokens.json says', () => {
    const result = site({ 'src/styles/tokens.css': ':root {\n    --ink: #16201b;\n    --paper: #ffffff;\n    --font: Georgia, serif;\n}\n' });
    assert.deepEqual(whats(result), ['src/styles/tokens.css:3 --paper: #ffffff', 'src/styles/tokens.css:1 --accent isn\'t in src/styles/tokens.css', 'src/styles/tokens.css:4 --font: Georgia, serif']);
});

test('words are judged the way Koati judges them', () => {
    const never = { kind: 'never', words: ['synergy', 'e-cargo solution'] };
    assert.equal(breaks([never], 'Real Synergy here').length, 1);
    assert.equal(breaks([never], 'Synergystic is not the word').length, 0);
    assert.equal(breaks([never], 'Our e-cargo solution').length, 1);
    assert.equal(breaks([{ kind: 'max_chars', value: 20 }], 'Haul more.   Drive less.').length, 1);
    assert.equal(breaks([{ kind: 'max_chars', value: 20 }], ' Haul more. ').length, 0);
    assert.equal(breaks([{ kind: 'no_exclamation' }], 'Ride today!').length, 1);
});

test('colors read the way a browser reads them', () => {
    assert.deepEqual(rgbOf('#E8572A'), [232, 87, 42]);
    assert.deepEqual(rgbOf('#fff'), [255, 255, 255]);
    assert.deepEqual(rgbOf('White'), [255, 255, 255]);
    assert.deepEqual(rgbOf('rgba(232, 87, 42, 0.5)'), [232, 87, 42]);
    assert.deepEqual(rgbOf('hsl(0 100% 50%)'), [255, 0, 0]);
    assert.equal(rgbOf('oklch(70% 0.1 30)'), null);
});

test('frontmatter, with quotes and nesting', () => {
    const { fields } = frontmatter(['---', "heading: 'It''s here' # a comment", 'cta:', '  label: "Say \\"hi\\""', 'plain: words # gone', '---'].join('\n'));
    assert.deepEqual(fields, { heading: { text: "It's here", line: 2 }, 'cta.label': { text: 'Say "hi"', line: 4 }, plain: { text: 'words', line: 5 } });
});

test('a part the list does not name fails, and so does one that is not where the list says', () => {
    const parts = JSON.stringify({
        parts: [
            { name: 'Button', file: 'src/components/CallToAction.astro', use: 'The page’s one button.' },
            { name: 'Hero', file: 'src/components/Hero.astro', use: 'The top of a page.' },
            { name: 'Band', file: 'src/components/Band.astro', use: 'At most one a page.' },
        ],
    });
    const result = site({
        'brand/parts.json': parts,
        'src/components/Hero.astro': '<section class="hero"><slot /></section>\n',
        'src/components/PromoCard.astro': '<div class="promo"><slot /></div>\n',
    });
    assert.deepEqual(whats(result), ['brand/parts.json:1 Band: src/components/Band.astro', 'src/components/PromoCard.astro:1 A part brand/parts.json doesn’t name']);

    assert.deepEqual(whats(site({ 'brand/parts.json': null, 'src/components/PromoCard.astro': '<div />\n' })), [], 'A site that lists no parts is not held to a list.');
    assert.deepEqual(whats(site({ 'brand/parts.json': '{"note": "nothing"}' })), ['brand/parts.json:1 No list of parts']);
});

test('a part from a package the site depends on is there without installing it', () => {
    const parts = JSON.stringify({
        parts: [
            { name: 'Button', file: 'src/components/CallToAction.astro', use: 'The page’s one button.' },
            { name: 'Section', file: '@nocodesupplyco/mast-astro/components/Section.astro', use: 'Every band of a page.' },
            { name: 'Slider', file: '@someone/sliders/Slider.astro', use: 'Not a package this site has.' },
        ],
    });
    assert.deepEqual(whats(site({ 'brand/parts.json': parts })), ['brand/parts.json:1 Slider: @someone/sliders/Slider.astro']);
});
