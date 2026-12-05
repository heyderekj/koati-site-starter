import type { ReactNode } from 'react';
import { snippet } from '@/lib/koati';
import '@/styles/tokens.css';
import './site.css';

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body>
                {children}
                {snippet && <script src={snippet.src} data-site={snippet.site} data-build={snippet.build} defer />}
            </body>
        </html>
    );
}
