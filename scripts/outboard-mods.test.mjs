// The Koati tab and look in outboard/mods/ build the way Outboard builds it in `astro dev`.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const mods = fileURLToPath(new URL('../outboard/mods', import.meta.url));

test('the Koati tab and look build', async () => {
    // Outboard's own builder; the package doesn't export it, so it's read from the install.
    const { buildSiteMods } = await import('../node_modules/@nocodesupplyco/outboard/dist/server/site-mods.js');
    const built = await buildSiteMods(mods);
    assert.ok(built, 'outboard/mods/index.tsx is missing');
    const code = new TextDecoder().decode(built.bytes);
    assert.match(code, /koati:open/);
    assert.match(code, /"koati"/);
    // Koati's look carries its own font. The credit to Outboard is in the code, not on the page.
    assert.match(code, /Figtree/);
    assert.doesNotMatch(code, /Powered by Outboard/);
});

/*
 * Outboard's class names may change between versions (its THEMES.md says so).
 * A rename wouldn't break the build, only drop part of the look without a
 * word, so an update that renames one fails here and names it.
 */
test('Outboard still has every name Koati’s look styles', () => {
    const css = readFileSync(`${mods}/themes/koati/theme.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const names = new Set(css.match(/(?<=\.)[a-z][\w-]*|--[a-z][\w-]*/g));
    const dist = fileURLToPath(new URL('../node_modules/@nocodesupplyco/outboard/dist/', import.meta.url));
    const overlay = readdirSync(dist)
        .filter((file) => /^overlay.*\.js$/.test(file))
        .map((file) => readFileSync(dist + file, 'utf8'))
        .join('\n');
    // A class in a stylesheet follows a space or punctuation; `thing.state` in the code follows a name.
    const missing = [...names].filter((name) => !new RegExp(name.startsWith('--') ? `${name}(?![\\w-])` : `(?<![\\w$)\\].?])\\.${name}(?![\\w-])`).test(overlay));
    assert.ok(names.size > 20, 'found no names to check in theme.css');
    assert.deepEqual(missing, [], 'Outboard renamed these: update outboard/mods/themes/koati/theme.css');
});
