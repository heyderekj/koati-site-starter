import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, mock, test } from 'node:test';
import { Fragment, createElement as h, useId } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import koati from '../index.mjs';

const root = mkdtempSync(join(tmpdir(), 'koati-next-'));
const here = process.cwd();
const says = [];

const FILES = {
    'Story.tsx': "interface Props { heading: string; body?: RichText; photo?: string; photoAlt?: string; items?: { title: string }[]; layout?: 'wide' | 'narrow' }\nexport default function Story({ heading, body, photo, items = [], layout = 'narrow' }: Props) {}",
    'Shouts.tsx': 'interface Props { heading: string; body: string }',
    'Hooked.tsx': 'interface Props { heading: string }',
    'Loose.tsx': 'interface Props { heading: string; note: string }',
    'InBrowser.tsx': 'interface Props { heading: string; href: string }',
    'Maybe.tsx': 'interface Props { heading?: string }',
    'Dated.tsx': 'interface Props { heading: string }',
    'OnlyReal.tsx': 'interface Props { date: string }',
};
const Card = async ({ title, children }) => h('li', { title }, children);
const Story = ({ heading, body, photo, photoAlt, items = [], layout = 'narrow' }) =>
    h('section', { className: layout }, h('h2', null, heading), body && h('div', { dangerouslySetInnerHTML: { __html: body } }), photo && h('img', { src: photo, alt: photoAlt }), h('ul', null, items.map((item) => h(Card, { key: item.title, title: item.title }, item.title))));
const Shouts = ({ heading, body }) => h('section', null, h('h2', null, heading.toUpperCase()), h('p', null, `${body.slice(0, 3)}…`));
const Hooked = ({ heading }) => h('section', { id: useId() }, h('h2', null, heading));
const Loose = ({ heading, note }) => h(Fragment, null, h('h2', null, heading), h('p', null, 'Note: ', note));
const OnlyReal = ({ date }) => h('time', null, new Date(date).toISOString());
/** What the server has of a component that runs in the browser. */
const InBrowser = Object.assign(({ heading, ...rest }) => h('a', rest, heading), { $$typeof: Symbol.for('react.client.reference') });
const Maybe = ({ heading }) => heading ? h(Fragment, null, h(InBrowser, { heading: 'Script' }), h('section', null, h('h2', null, heading))) : null;
const Dated = ({ heading }) => h('section', null, h(Clock, { at: new Date(0) }), h('h2', null, heading));
const Clock = Object.assign(() => h('i'), { $$typeof: Symbol.for('react.client.reference') });

let site;
before(() => {
    mkdirSync(join(root, 'components/sections'), { recursive: true });
    for (const [file, code] of Object.entries(FILES)) writeFileSync(join(root, 'components/sections', file), code);
    process.chdir(root);
    mock.method(console, 'warn', (words) => says.push(words));
    mock.method(console, 'error', () => {});
    site = koati({ root: 'next', parts: Object.fromEntries(Object.entries({ story: Story, shouts: Shouts, hooked: Hooked, loose: Loose, inBrowser: InBrowser, maybe: Maybe, dated: Dated, onlyReal: OnlyReal }).map(([part, one]) => [part, { default: one }])) });
});
after(() => {
    process.chdir(here);
    rmSync(root, { recursive: true });
});

/** React asks for a page's pictures early. That's its own. */
const drawn = async (of, page = 'index') => renderToStaticMarkup(await site.Sections({ of, page })).replace(/^(<link rel="preload"[^>]*>)+/, '');

test('each element says what it shows, through the site’s own components', async () => {
    assert.equal(
        await drawn([{ part: 'story', key: 'a', heading: 'Why & how', body: '<p>So</p>', photo: '/b.jpg', photoAlt: '', items: [{ title: 'One' }, { title: 'Two' }] }], 'about/us é'),
        '<section class="narrow" data-koati-section="a story"><h2 data-koati-prop="heading">Why &amp; how</h2><div data-koati-prop="body"><p>So</p></div><img src="/b.jpg" alt="" data-koati-prop-src="photo"/>' +
            '<ul><li title="One" data-koati-prop-title="items.0.title" data-koati-prop="items.0.title">One</li><li title="Two" data-koati-prop-title="items.1.title" data-koati-prop="items.1.title">Two</li></ul></section>' +
            '<template data-koati-sections="about/us%20%C3%A9 sections"></template>',
    );
});

test('hidden and unknown sections aren’t drawn, and a page can have none', async () => {
    assert.equal(await drawn([{ part: 'story', heading: 'a', hidden: true }, { part: 'constructor' }, { _type: 'story', _key: 'k.1', heading: 'b' }]), '<section class="narrow" data-koati-section="k%2E1 story"><h2 data-koati-prop="heading">b</h2><ul></ul></section><template data-koati-sections="index sections"></template>');
    assert.match(says.join('\n'), /No section called “constructor”/);
    assert.equal(await drawn(undefined), '<template data-koati-sections="index sections"></template>');
});

test('a section with a layout of its own on a screen is drawn once for each way it is', async () => {
    const html = await drawn([{ part: 'story', key: 'a', heading: 'Hi', layoutOnMobile: 'wide', onTablet: 'hidden', onMobile: 'shown' }]);

    assert.match(html, /<div data-koati-section="a story" data-koati-on="desktop" style="display:contents"><section class="narrow"><h2 data-koati-prop="heading">Hi<\/h2><ul><\/ul><\/section><\/div><div data-koati-section="a story" data-koati-on="mobile" style="display:contents"><section class="wide">/);
    assert.match(html, /<style[^>]*>@media/);
});

test('a section that rewrites its copy is drawn as it is', async () => {
    assert.match(await drawn([{ part: 'shouts', key: 's', heading: 'Loud', body: 'Cut short' }]), /^<section data-koati-section="s shouts"><h2>LOUD<\/h2><p>Cut…<\/p><\/section>/);
    assert.match(says.join('\n'), /Shouts changes its copy before showing it/);
});

test('one that only React can draw, or that runs in the browser, still shows', async () => {
    assert.match(await drawn([{ part: 'hooked', key: 'h', heading: 'Hi' }]), /^<template data-koati-section="h hooked"><\/template><section id="[^"]+"><h2>Hi<\/h2><\/section>/);
    assert.equal(await drawn([{ part: 'inBrowser', key: 'b', heading: 'Hi', href: '/a' }]), '<template data-koati-section="b inBrowser"></template><a href="/a" data-koati-prop-href="href">Hi</a><template data-koati-sections="index sections"></template>');
});

test('one that shows nothing, or starts with something else, has a mark before it', async () => {
    assert.equal(await drawn([{ part: 'maybe', key: 'm' }]), '<template data-koati-section="m maybe"></template><template data-koati-sections="index sections"></template>');
    assert.equal((await drawn([{ part: 'maybe', key: 'm', heading: 'Hi' }])).split('<template data-koati-sections')[0], '<template data-koati-section="m maybe"></template><a>Script</a><section data-koati-section="m maybe"><h2 data-koati-prop="heading">Hi</h2></section>');
});

test('a page file with nothing under its sections still builds', async () => {
    assert.equal(await drawn(null), '<template data-koati-sections="index sections"></template>');
    assert.equal(await drawn([null, 'story']), '<template data-koati-sections="index sections"></template>');
});

test('a date made while drawing doesn’t cost a section its marks', async () => {
    assert.match(await drawn([{ part: 'dated', key: 'd', heading: 'Hi' }]), /<h2 data-koati-prop="heading">Hi/);
});

test('nothing of Koati’s is left in the copy, and each outermost element is named', async () => {
    const html = await drawn([{ part: 'loose', key: 'l', heading: 'A', note: 'B' }]);
    assert.match(html, /^<h2 data-koati-prop="heading" data-koati-section="l loose">A<\/h2><p data-koati-section="l loose">Note: B<\/p>/);
    assert.doesNotMatch(html, /[\uE000-\uE002]/);
});

test('every look is drawn, and one that can’t be never stops the build', async () => {
    const looks = renderToStaticMarkup(await site.Looks({ part: 'story' }));
    assert.deepEqual([...looks.matchAll(/data-koati-look="([^"]*)"/g)].map(([, look]) => look.replaceAll('&quot;', '"')), ['{"layout":"narrow"}', '{"layout":"wide"}']);
    assert.match(looks, /data-koati-prop="items\.0\.title"/);
    assert.equal(renderToStaticMarkup(await site.Looks({ part: 'onlyReal' })), '');
});

test('the list says what each takes, and where its file is in the repository', () => {
    const [story] = site.list().parts;
    assert.deepEqual(story, {
        part: 'story',
        name: 'Story',
        file: 'next/components/sections/Story.tsx',
        use: undefined,
        props: { heading: 'text', 'body?': 'rich', 'photo?': 'image', 'photoAlt?': 'text', 'items?': [{ title: 'text' }], 'layout?': ['wide', 'narrow'] },
        starts: { layout: 'narrow' },
        drawn: '/.well-known/koati-parts/story',
    });
});
