// The user guide (docs/USER_GUIDE.uk.md) read into chapters for the in-app «Посібник», so the app and
// GitHub show one and the same text. Only what the guide uses is understood: headings, paragraphs, lists
// one level deep, quotes, bold, code, links, centred screenshots and rules. It becomes plain data that React
// renders as text, never HTML.

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'b'; v: Inline[] }
  | { t: 'code'; v: string }
  | { t: 'link'; href: string; v: Inline[] };

export interface ListItem {
  v: Inline[];
  sub?: ListBlock;
}
export interface ListBlock {
  t: 'list';
  ordered: boolean;
  items: ListItem[];
}
export type Block =
  | { t: 'h'; level: number; v: Inline[]; id: string }
  | { t: 'p'; v: Inline[] }
  | ListBlock
  | { t: 'quote'; v: Inline[] }
  | { t: 'images'; items: Array<{ src: string; alt: string }> }
  | { t: 'hr' };

export interface Chapter {
  /** the heading's anchor, as GitHub makes it */
  id: string;
  /** the number in «## 5. Аналітика», if there is one */
  num: number | null;
  title: string;
  blocks: Block[];
  /** every anchor inside, so a link to a subheading finds its chapter */
  anchors: string[];
}

export interface Guide {
  title: string;
  intro: Block[];
  chapters: Chapter[];
}

/** A heading's anchor the way GitHub makes it: lower case, punctuation dropped, spaces to hyphens. */
export function slug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

const plain = (v: Inline[]): string => v.map((i) => (i.t === 'text' || i.t === 'code' ? i.v : plain(i.v))).join('');

/** Bold, code, [links](…) and <https://…> in one line of text. */
export function inline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|<(https?:\/\/[^>\s]+)>/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ t: 'text', v: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ t: 'b', v: inline(m[1]) });
    else if (m[2] !== undefined) out.push({ t: 'code', v: m[2] });
    else if (m[3] !== undefined) out.push({ t: 'link', href: m[4], v: inline(m[3]) });
    else out.push({ t: 'link', href: m[5], v: [{ t: 'text', v: m[5].replace(/^https?:\/\//, '').replace(/\/$/, '') }] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out.map((i) => (i.t === 'text' ? { ...i, v: i.v.replace(/&nbsp;/g, ' ') } : i));
}

const LIST = /^(\s*)(?:[-*]|(\d+)\.)\s+(.*)$/;

function parseBlocks(lines: string[]): Block[] {
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const heading = /^(#{3,6})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({ t: 'h', level: heading[1].length, v: inline(heading[2]), id: slug(heading[2].replace(/\*\*/g, '')) });
      i++;
      continue;
    }
    if (/^---+\s*$/.test(line)) {
      blocks.push({ t: 'hr' });
      i++;
      continue;
    }
    if (/^<p\b/.test(line.trim())) {
      // a centred row of screenshots, on one line or several
      let html = line;
      while (!/<\/p>/.test(html) && i + 1 < lines.length) html += '\n' + lines[++i];
      i++;
      const items = [...html.matchAll(/<img\s+[^>]*src="([^"]+)"[^>]*?(?:alt="([^"]*)")?[^>]*>/g)].map((m) => ({
        src: m[1].replace(/^screenshots\//, ''),
        alt: /alt="([^"]*)"/.exec(m[0])?.[1] ?? '',
      }));
      if (items.length) blocks.push({ t: 'images', items });
      continue;
    }
    if (line.startsWith('>')) {
      const text: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) text.push(lines[i++].replace(/^>\s?/, ''));
      blocks.push({ t: 'quote', v: inline(text.join(' ')) });
      continue;
    }
    const first = LIST.exec(line);
    if (first && !first[1]) {
      const list: ListBlock = { t: 'list', ordered: !!first[2], items: [] };
      while (i < lines.length) {
        const m = LIST.exec(lines[i]);
        if (!m) {
          // a wrapped line belongs to the item above it
          if (lines[i].trim() && /^\s+\S/.test(lines[i]) && list.items.length) {
            const item = list.items[list.items.length - 1];
            item.v = [...item.v, { t: 'text', v: ' ' }, ...inline(lines[i].trim())];
            i++;
            continue;
          }
          break;
        }
        if (m[1]) {
          const parent = list.items[list.items.length - 1];
          if (parent) {
            parent.sub ??= { t: 'list', ordered: !!m[2], items: [] };
            parent.sub.items.push({ v: inline(m[3]) });
          }
        } else list.items.push({ v: inline(m[3]) });
        i++;
      }
      blocks.push(list);
      continue;
    }
    const text: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{2,6}\s|>|---+\s*$|<p\b)/.test(lines[i].trim()) && !(LIST.exec(lines[i]) && !LIST.exec(lines[i])![1])) text.push(lines[i++].trim());
    blocks.push({ t: 'p', v: inline(text.join(' ')) });
  }
  return blocks;
}

const TOC = 'зміст';

export function parseGuide(markdown: string): Guide {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const title = (lines.find((l) => l.startsWith('# ')) ?? '').replace(/^#\s+/, '');
  const sections: Array<{ heading: string; lines: string[] }> = [{ heading: '', lines: [] }];
  for (const line of lines) {
    if (line.startsWith('# ')) continue;
    if (/^##\s/.test(line)) sections.push({ heading: line.replace(/^##\s+/, ''), lines: [] });
    else sections[sections.length - 1].lines.push(line);
  }
  const trimRules = (blocks: Block[]) => {
    while (blocks.length && blocks[blocks.length - 1].t === 'hr') blocks.pop();
    while (blocks.length && blocks[0].t === 'hr') blocks.shift();
    return blocks;
  };
  const chapters = sections
    .slice(1)
    .filter((s) => slug(s.heading) !== TOC)
    .map((s): Chapter => {
      const m = /^(\d+)\.\s*(.*)$/.exec(s.heading);
      const blocks = trimRules(parseBlocks(s.lines));
      const id = slug(s.heading);
      return {
        id,
        num: m ? Number(m[1]) : null,
        title: m ? m[2] : s.heading,
        blocks,
        anchors: [id, ...blocks.flatMap((b) => (b.t === 'h' ? [b.id] : []))],
      };
    });
  return { title, intro: trimRules(parseBlocks(sections[0].lines)), chapters };
}

/** The chapter a «#anchor» link inside the guide points to. */
export function chapterOf(guide: Guide, anchor: string): Chapter | undefined {
  const id = decodeURIComponent(anchor.replace(/^#/, ''));
  return guide.chapters.find((c) => c.anchors.includes(id));
}

/** Every internal link in a set of blocks, for checking they all lead somewhere. */
export function anchorLinks(blocks: Block[]): string[] {
  const fromInline = (v: Inline[]): string[] =>
    v.flatMap((i) => (i.t === 'link' ? [...(i.href.startsWith('#') ? [i.href] : []), ...fromInline(i.v)] : i.t === 'b' ? fromInline(i.v) : []));
  return blocks.flatMap((b) => {
    if (b.t === 'p' || b.t === 'quote' || b.t === 'h') return fromInline(b.v);
    if (b.t === 'list') return b.items.flatMap((it) => [...fromInline(it.v), ...(it.sub ? anchorLinks([it.sub]) : [])]);
    return [];
  });
}

export { plain as inlineText };
