import koati from 'koati-next';
import * as Invite from '@/components/sections/Invite';
import * as Points from '@/components/sections/Points';
import * as Questions from '@/components/sections/Questions';
import * as Quote from '@/components/sections/Quote';
import * as SideBySide from '@/components/sections/SideBySide';
import * as Text from '@/components/sections/Text';

/**
 * The sections a page can be made of, by what a page calls each. A new file
 * in components/sections goes on this list too.
 *
 * `root` is where this app is in the repository, as in lib/pages.ts. If you
 * move it to the repository's root, take it out.
 */
export const sections = koati({
    root: 'next',
    parts: { invite: Invite, points: Points, questions: Questions, quote: Quote, sideBySide: SideBySide, text: Text },
});
