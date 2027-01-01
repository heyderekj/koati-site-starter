import { defineTheme } from '@nocodesupplyco/outboard/mods';
import css from './theme.css';
import figtree from './figtree.woff2';

/** The toolbar in Koati's look: Figtree, white panels, near-black buttons. A release's color is its dot and nothing else. */
export default defineTheme({
    id: 'koati',
    name: 'Koati',
    blurb: 'White panels, black buttons, Figtree',
    layout: 'dock',
    surface: 'outlined',
    fonts: {
        primary: { family: 'Figtree', file: figtree, weight: '300 900' },
        accent: { family: 'Figtree', file: figtree, weight: '300 900' },
    },
    tokens: { color: { light: '#f5f5f5', dark: '#121212' }, radius: { base: '7px' }, font: { size: '13px' } },
    css,
});
