// The Koati tab and look in outboard/mods/ build the way Outboard builds it in `astro dev`.
import assert from 'node:assert/strict';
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
    // Koati's look carries its own font, and the toolbar credits Outboard in Settings.
    assert.match(code, /Figtree/);
    assert.match(code, /Powered by Outboard/);
});
