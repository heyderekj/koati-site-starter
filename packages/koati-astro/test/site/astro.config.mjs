import { defineConfig } from 'astro/config';
import koati from '../../index.mjs';

export default defineConfig({ integrations: [koati()], devToolbar: { enabled: false } });
