// The Koati tab in outboard/mods/ builds the way Outboard builds it in `astro dev`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const mods = fileURLToPath(new URL('../outboard/mods', import.meta.url));

test('the Koati tab builds', async () => {
    // Outboard's own builder; the package doesn't export it, so it's read from the install.
    const { buildSiteMods } = await import('../node_modules/@nocodesupplyco/outboard/dist/server/site-mods.js');
    const built = await buildSiteMods(mods);
    assert.ok(built, 'outboard/mods/index.tsx is missing');
    const code = new TextDecoder().decode(built.bytes);
    assert.match(code, /koati:open/);
    assert.match(code, /"koati"/);
});

test('the Next.js version carries the same Koati tab', () => {
    // Outboard reads mods from the outboard/ beside each app, so the tab is in both; change them together.
    const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
    assert.equal(read('../next/frontend/outboard/mods/index.tsx'), read('../outboard/mods/index.tsx'));
});
