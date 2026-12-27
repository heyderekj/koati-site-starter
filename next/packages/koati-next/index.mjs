import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { Fragment, createElement } from 'react';
import { looksOf, standIns } from './looks.mjs';
import { draw, wrap, written } from './marks.mjs';
import { listed, partOf, propsOf } from './props.mjs';
import { drawable } from './rich.mjs';

/**
 * Pages made of sections, that Koati can add to, move and change.
 *
 * What each section takes is read from its own `interface Props` when the
 * site is built. React writes no comments, so where a section starts is an
 * attribute on its first element, or on an empty `<template>` before it, and a
 * `<template>` after the last one says which page it is. Neither changes what a visitor sees, and it adds no
 * JavaScript to the site.
 */
export default function koati({ parts, folder = 'components/sections', root = '' }) {
    let known;
    const all = () => (known ??= read(parts, folder, root));

    return {
        names: Object.keys(parts),

        list: (drawn = '/.well-known/koati-parts') => ({
            version: 1,
            parts: Object.entries(all()).map(([part, { name, file, use, props }]) => ({
                part,
                name,
                file,
                use,
                props: listed(props),
                starts: Object.fromEntries(props.filter((p) => p.default !== undefined).map((p) => [p.name, p.default])),
                drawn: `${drawn}/${part}`,
            })),
        }),

        async Sections({ of = [], page, list = 'sections' }) {
            const place = String(page).split('/').map(written).join('/');
            const sections = await Promise.all(
                // A page file with nothing under `sections:` gives null.
                (of ?? []).map(async (section, i) => {
                    if (!section || typeof section !== 'object') return null;
                    // One without a key is its place in the list, hidden ones counted.
                    const { _type, _key, part = _type, key = _key ?? i, hidden, ...given } = section;
                    if (hidden === true) return null;
                    const found = Object.hasOwn(parts, String(part)) ? all()[part] : null;
                    if (!found) {
                        console.warn(`[koati] No section called “${part}” (${page}). It’s left out of the page.`);
                        return null;
                    }
                    const { drawn, problem } = await marked(found, drawable(given, found.props, _type !== undefined), `${written(key)} ${written(part)}`);
                    if (problem) console.warn(`[koati] ${found.name} ${problem}`);

                    return createElement(Fragment, { key: String(key) }, drawn);
                }),
            );

            return createElement(Fragment, null, ...sections, createElement('template', { 'data-koati-sections': `${place} ${written(list)}` }));
        },

        async Looks({ part }) {
            const found = all()[part];
            const values = { ...standIns(found.props), ...found.sample };
            // One that can't be drawn with stand-in copy is left out: it never stops the site's build.
            const looks = await Promise.all(
                looksOf(found.props).map(async (look, i) => {
                    const { drawn, failed } = await marked(found, { ...values, ...look }).catch(() => ({ failed: true }));

                    return failed ? null : createElement('div', { key: i, 'data-koati-look': JSON.stringify(look) }, drawn);
                }),
            );

            return createElement(Fragment, null, ...looks);
        },
    };
}

async function marked({ Part, props }, values, section) {
    const { wrapped, words } = wrap(values, props);
    const copy = wrap(values, props, ['text', 'rich']).wrapped;

    return draw(Part, { plain: values, wrapped, copy }, words, section);
}

function read(parts, folder, root) {
    const dir = join(process.cwd(), folder);
    const files = new Map((existsSync(dir) ? readdirSync(dir) : []).filter((file) => /\.[jt]sx$/.test(file)).map((file) => [partOf(file), file]));
    const at = (file) => [root, folder, file].flatMap((one) => one.split('/')).filter((one) => one && one !== '.').join('/');
    const names = named(root);

    return Object.fromEntries(
        Object.entries(parts).map(([part, { default: Part, sample }]) => {
            const file = files.get(part);
            if (!file) console.warn(`[koati] No file for the section “${part}” in ${folder}, so Koati can’t offer what it takes.`);
            const code = file ? readFileSync(join(dir, file), 'utf8') : '';
            const props = propsOf(code);
            if (file && !props.length && /\b(interface|type)\s+\w*Props\b/.test(code)) console.warn(`[koati] ${at(file)} has Props that couldn’t be read, so Koati can’t offer what it takes. Write them as \`interface Props { … }\`.`);
            const known = names.get(file && at(file)) ?? names.get(part);
            const name = file ? file.slice(0, -extname(file).length).replace(/(?<=[a-z])(?=[A-Z])/g, ' ') : part;

            return [part, { Part, sample, props, name: known?.name ?? name, use: known?.use, file: file && at(file) }];
        }),
    );
}

/** What people call each part, and when to use it: the repository's `brand/parts.json`, where it keeps one, by its file or by the section it's another version of. */
function named(root) {
    const up = root.split('/').filter((one) => one && one !== '.').map(() => '..');
    try {
        const { parts } = JSON.parse(readFileSync(join(process.cwd(), ...up, 'brand/parts.json'), 'utf8'));

        return new Map(parts.flatMap((p) => [[p.file, p], ...(p.file.includes('/sections/') ? [[partOf(p.file.split('/').pop()), p]] : [])]));
    } catch {
        return new Map();
    }
}
