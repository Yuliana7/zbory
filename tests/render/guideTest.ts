import { existsSync, readFileSync } from 'node:fs';
import { anchorLinks, chapterOf, inline, parseGuide, slug } from '../../src/utils/guide';

const check = (label: string, ok: boolean) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) process.exitCode = 1;
};

const md = readFileSync('docs/USER_GUIDE.uk.md', 'utf8');
const guide = parseGuide(md);

check('slug: like GitHub', slug('4. «Активні»: ваші банки') === '4-активні-ваші-банки' && slug("Прив'язати банку друга") === 'привязати-банку-друга');
check('title', guide.title.includes('посібник'));
check('chapters: the table of contents is not one', !guide.chapters.some((c) => c.id === 'зміст') && guide.chapters.length >= 12);
check('chapters: numbered ones keep their number', guide.chapters[0].num === 1 && guide.chapters[0].title === 'Що потрібно, щоб почати');

// every «#…» link in the guide (the table of contents included) lands on a chapter
const tocLinks = [...md.matchAll(/\]\((#[^)]+)\)/g)].map((m) => m[1]);
const missing = tocLinks.filter((a) => !chapterOf(guide, a));
check(`every #link leads to a chapter (${tocLinks.length} links)`, missing.length === 0);
if (missing.length) console.log('   missing:', missing.join(', '));
check('links found by the parser too', guide.chapters.flatMap((c) => anchorLinks(c.blocks)).every((a) => chapterOf(guide, a)));

// every screenshot it names exists
const images = guide.chapters.flatMap((c) => c.blocks.flatMap((b) => (b.t === 'images' ? b.items : [])));
check(`screenshots are read (${images.length})`, images.length >= 30 && images.every((i) => /^[\w-]+\.jpg$/.test(i.src) && i.alt.length > 0));
check('every screenshot exists', images.every((i) => existsSync(`docs/screenshots/${i.src}`)));

const parts = inline('Натисніть **«Додати»** і `код`, [розділ](#5-аналітика) або <https://example.com/>.');
check('inline: bold, code, links', parts.some((p) => p.t === 'b') && parts.some((p) => p.t === 'code') && parts.filter((p) => p.t === 'link').length === 2);
check('inline: a bare url shows without https', parts.some((p) => p.t === 'link' && p.v[0].t === 'text' && p.v[0].v === 'example.com'));

const lists = guide.chapters[0].blocks.filter((b) => b.t === 'list');
check('lists: one level of nesting', lists.some((l) => l.t === 'list' && l.items.some((it) => (it.sub?.items.length ?? 0) >= 4)));
check('quotes are read', guide.chapters.some((c) => c.blocks.some((b) => b.t === 'quote')));
check('no stray markdown in text', !JSON.stringify(guide.chapters).includes('**'));
