import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listed, partOf, propsOf } from './props.mjs';

const VIRTUAL = 'virtual:koati-astro/parts';

/**
 * Pages made of sections, that Koati can add to, move and change.
 *
 * Every `.astro` file in `sections` is a section. The integration
 * reads what each takes from its own `interface Props`, says so in
 * `/.well-known/koati-parts.json`, and draws each one at build time under
 * `/.well-known/koati-parts/`, in every look it has, so Koati can show a new
 * section in its place before anybody saves it. Nothing on the live site
 * answers to anything sent to it.
 *
 * @param {{ sections?: string }} [options]
 * @returns {import('astro').AstroIntegration}
 */
export default function koati({ sections = 'src/components/sections' } = {}) {
    return {
        name: 'koati-astro',
        hooks: {
            'astro:config:setup': ({ config, injectRoute, updateConfig }) => {
                const root = fileURLToPath(config.root);
                const here = (file) => new URL(file, import.meta.url);
                injectRoute({ pattern: '/.well-known/koati-parts.json', entrypoint: here('./parts.json.mjs'), prerender: true });
                injectRoute({ pattern: '/.well-known/koati-parts/[part]', entrypoint: here('./drawn.astro'), prerender: true });
                updateConfig({ vite: { plugins: [parts(root, sections)] } });
            },
        },
    };
}

/** The sections as a module: each component, the copy it stands in with, and what it takes. */
function parts(root, folder) {
    const dir = join(root, folder);

    return {
        name: 'koati-astro-parts',
        resolveId: (id) => (id === VIRTUAL ? '\0' + VIRTUAL : undefined),
        load(id) {
            if (id !== '\0' + VIRTUAL) return;
            const names = named(root);
            const found = (existsSync(dir) ? readdirSync(dir) : [])
                .filter((file) => file.endsWith('.astro'))
                .sort()
                .map((file) => {
                    this.addWatchFile(join(dir, file));
                    const at = `${folder.replace(/^\.?\/|\/$/g, '')}/${file}`;
                    const code = readFileSync(join(dir, file), 'utf8');
                    const props = propsOf(code);
                    if (!props.length && /\b(interface|type)\s+\w*Props\b/.test(code)) console.warn(`[koati-astro] ${at} has Props that couldn’t be read, so Koati can’t offer what it takes. Write them as \`interface Props { … }\`.`);

                    return { part: partOf(file), at, props, sample: /^export const sample\b/m.test(code), name: names.get(at)?.name ?? basename(file, '.astro').replace(/(?<=[a-z])(?=[A-Z])/g, ' '), use: names.get(at)?.use };
                });

            return [
                ...found.map((p, i) => `import * as p${i} from ${JSON.stringify(join(root, p.at))};`),
                `export const parts = {${found
                    .map((p, i) => `${JSON.stringify(p.part)}: { Part: p${i}.default, sample: ${p.sample ? `p${i}.sample` : '{}'}, ...${JSON.stringify({ name: p.name, file: p.at, use: p.use, props: p.props, listed: listed(p.props) })} }`)
                    .join(',\n')}};`,
            ].join('\n');
        },
        // A section made or taken away while the site is running.
        configureServer(server) {
            const again = (file) => {
                const module = file.startsWith(dir) && server.moduleGraph.getModuleById('\0' + VIRTUAL);
                if (module) server.moduleGraph.invalidateModule(module);
            };
            server.watcher.on('add', again).on('unlink', again);
        },
    };
}

/** What people call each part, and when to use it: `brand/parts.json`, where the site keeps one. */
function named(root) {
    try {
        const { parts } = JSON.parse(readFileSync(join(root, 'brand/parts.json'), 'utf8'));

        return new Map(parts.map((p) => [p.file, p]));
    } catch {
        return new Map();
    }
}
