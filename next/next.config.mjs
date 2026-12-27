/**
 * A static export, so the same build runs on Cloudflare, Netlify and Vercel
 * with nothing running on a request. `out/` is what each host serves.
 *
 * @type {import('next').NextConfig}
 */
export default {
    output: 'export',
    trailingSlash: false,
    transpilePackages: ['koati-next'],
};
