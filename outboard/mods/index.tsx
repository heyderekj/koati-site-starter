/**
 * Koati on Outboard's toolbar: a tab with what the agency has open on this
 * page and one box to ask them about it, Koati's look (`themes/koati/`), and a
 * page in Settings that credits Outboard.
 *
 * Outboard hands a mod no tokens, so the tab holds none either. It talks to
 * Koati's own line on the page, `window.koati` (Koati's docs/website-view.md
 * § Other tools on the page): the person signs in to Koati there, and every
 * ask goes as them, checked by Koati like one made with Koati's picker.
 * Without Koati's line on the page, the tab says so and does nothing else.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Button, Empty, Item, Section, closePanel, defineOutboard, openTab } from '@nocodesupplyco/outboard/mods';
import koatiTheme from './themes/koati/theme.js';

interface OpenOnPage {
    id: string;
    kind: 'pin' | 'change';
    who: string;
    words: string;
    at: string;
    status: string;
    card: string | null;
    href: string | null;
    selector: string | null;
}

type PinResult = { ok: true } | { ok: false; reason: 'signed-out' | 'not-on-page' | 'already-sent' | 'refused' | 'failed' };

interface KoatiOnPage {
    version: 1;
    signedIn: boolean;
    who: { name: string } | null;
    agency?: string | null;
    signIn(): void;
    pin(input: { note: string }): Promise<PinResult>;
    open?(): OpenOnPage[];
    show?(id: string): boolean;
    point?(): void;
}

const koati = () => (window as unknown as { koati?: KoatiOnPage }).koati;

/** Koati's line as it stands, and what's open here: again whenever either changes. */
function useKoati() {
    const read = () => {
        const k = koati();
        return { k, open: k?.open?.() ?? [] };
    };
    const [state, setState] = useState(read);
    useEffect(() => {
        const again = () => setState(read());
        again();
        window.addEventListener('koati:ready', again);
        window.addEventListener('koati:open', again);
        return () => {
            window.removeEventListener('koati:ready', again);
            window.removeEventListener('koati:open', again);
        };
    }, []);
    return state;
}

/** Koati's four tiles, in the toolbar's own ink. */
const mark = (
    <svg width="13" height="13" viewBox="0 0 600 600" fill="currentColor" aria-hidden="true">
        <path d="M64 0H228C276 0 292 16 292 64V228C292 276 276 292 228 292H64C16 292 0 276 0 228V64C0 16 16 0 64 0ZM372 0H540C584 0 600 16 600 60V68A224 224 0 0 1 376 292H372C324 292 308 276 308 228V64C308 16 324 0 372 0ZM64 308H228C276 308 292 324 292 372V536C292 584 276 600 228 600H64C16 600 0 584 0 536V372C0 324 16 308 64 308ZM376 308A224 224 0 0 1 600 532V540C600 584 584 600 540 600H372C324 600 308 584 308 536V372C308 324 324 308 372 308Z" />
    </svg>
);

const clip = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function Line({ children }: { children: ReactNode }) {
    return <p className="koati-line">{children}</p>;
}

type Sending = { at: 'idle' } | { at: 'sending' } | { at: 'sent' } | { at: 'failed'; reason: Exclude<PinResult, { ok: true }>['reason'] };

const SAYS: Record<Exclude<PinResult, { ok: true }>['reason'], (agency: string) => string> = {
    'signed-out': () => 'Your Koati sign-in ended. Sign in again, and the words stay here.',
    'not-on-page': () => 'That part isn’t on this page anymore.',
    'already-sent': (agency) => `${agency} has this already.`,
    refused: () => 'Koati didn’t take that. Write something to send.',
    failed: () => 'That didn’t reach Koati. Try again in a moment.',
};

function Ask({ k }: { k: KoatiOnPage }) {
    const agency = k.agency || 'your team';
    const [note, setNote] = useState('');
    const [sending, setSending] = useState<Sending>({ at: 'idle' });

    if (sending.at === 'sent') {
        return (
            <Section title={`Sent to ${agency}`}>
                <Line>It’s in {agency}’s Inbox with this page.</Line>
                <div className="koati-actions">
                    <Button onClick={() => setSending({ at: 'idle' })}>Ask another</Button>
                </div>
            </Section>
        );
    }

    const send = async () => {
        if (!note.trim() || sending.at === 'sending') return;
        setSending({ at: 'sending' });
        const result = await k.pin({ note });
        if (result.ok) {
            setNote('');
            setSending({ at: 'sent' });
        } else setSending({ at: 'failed', reason: result.reason });
    };

    return (
        <Section title={`Ask ${agency} about this page`}>
            <textarea
                className="koati-box"
                aria-label={`Ask ${agency} about this page`}
                placeholder="What should change?"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void send();
                }}
            />
            {sending.at === 'failed' ? <Line>{SAYS[sending.reason](agency)}</Line> : null}
            <div className="koati-actions">
                {k.point ? (
                    <Button
                        onClick={() => {
                            closePanel();
                            k.point?.();
                        }}
                    >
                        Point at a part
                    </Button>
                ) : null}
                <Button variant="primary" disabled={!note.trim() || sending.at === 'sending'} onClick={() => void send()}>
                    {sending.at === 'sending' ? 'Sending' : `Send to ${agency}`}
                </Button>
            </div>
        </Section>
    );
}

function Panel() {
    const { k, open } = useKoati();

    if (!k) {
        return <Empty>Koati isn’t on this page. Add Koati’s line to the site to see what your team has open here.</Empty>;
    }

    if (!k.signedIn) {
        return (
            <div className="koati-pad">
                <Line>Sign in to Koati to see what’s open on this page and ask about it.</Line>
                <div className="koati-actions">
                    <Button variant="primary" onClick={() => k.signIn()}>
                        Sign in to Koati
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <>
            <Section title="Open on this page">
                {open.length === 0 ? <Line>Comments and changes still open here show up in this list.</Line> : null}
                {open.map((item) => (
                    <Item
                        key={item.id}
                        title={clip(item.words)}
                        detail={[item.who, item.card ?? item.status].filter(Boolean).join(' · ')}
                        onClick={() => {
                            if (item.href) window.open(item.href, '_blank', 'noopener');
                            else if (k.show?.(item.id)) closePanel();
                        }}
                    />
                ))}
            </Section>
            <Ask k={k} />
        </>
    );
}

/** Who makes the toolbar, said once and quietly. */
const outboardMark = (
    <svg width="16" height="13" viewBox="0 0 101 82" fill="currentColor" fillRule="evenodd" aria-hidden="true">
        <path d="M50 0C88 0 101 5 101 41S88 82 50 82 0 77 0 41 12 0 50 0ZM30.5 49H70.5V65H30.5Z" />
    </svg>
);

function About() {
    return (
        <div className="koati-pad">
            <Line>Comments, edits and releases on this page are powered by Outboard, open source by No-Code Supply Co.</Line>
            <div className="koati-actions">
                <Button onClick={() => window.open('https://github.com/nocodesupplyco/outboard', '_blank', 'noopener')}>See Outboard on GitHub</Button>
            </div>
        </div>
    );
}

export default defineOutboard({
    themes: [koatiTheme],
    settings: [{ id: 'about', label: 'About this toolbar', detail: 'Powered by Outboard', icon: outboardMark, Page: About, everyone: true }],
    tabs: [
        {
            id: 'koati',
            label: 'Koati',
            icon: mark,
            key: 'k',
            Panel,
            useBadge: () => useKoati().open.length,
        },
    ],
    commands: [
        {
            id: 'koati-ask',
            label: 'Ask about this page in Koati',
            keywords: ['koati', 'agency', 'ask', 'request'],
            icon: mark,
            when: () => Boolean(koati()),
            run: () => openTab('koati'),
        },
        {
            id: 'koati-point',
            label: 'Point at a part with Koati',
            keywords: ['koati', 'comment', 'pin'],
            icon: mark,
            when: () => Boolean(koati()?.signedIn && koati()?.point),
            run: () => koati()?.point?.(),
        },
    ],
    css: `
        .koati-pad { padding-top: 8px; }
        .koati-line { margin: 0 8px 8px; font-size: 13px; line-height: 1.45; opacity: .75; text-wrap: pretty; }
        .koati-box { box-sizing: border-box; display: block; width: calc(100% - 16px); margin: 0 8px; resize: vertical; min-height: 72px; padding: 8px 10px; border-radius: 8px;
            border: 1px solid color-mix(in srgb, currentColor 18%, transparent); background: transparent; color: inherit; font: inherit; font-size: 13px; }
        .koati-box:focus { outline: 2px solid color-mix(in srgb, currentColor 35%, transparent); outline-offset: 1px; }
        .koati-actions { display: flex; gap: 8px; justify-content: flex-end; margin: 8px 8px 0; }
    `,
});
