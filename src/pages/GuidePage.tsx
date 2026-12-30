import { Fragment, useEffect, useMemo, type ComponentType, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import guideMarkdown from '../../docs/USER_GUIDE.uk.md?raw';
import { chapterOf, parseGuide, type Block, type Chapter, type Inline } from '../utils/guide';
import { guideImage } from '../utils/quickStart';
import type { IconProps } from '../icons';
import {
  ArchiveIcon, ArrowLeftIcon, ArrowRightIcon, ChartIcon, ChatIcon, CheckCircleIcon, ChevronRightIcon, ClipboardCheckIcon, EditIcon,
  FolderIcon, GiftIcon, ImageIcon, LinkIcon, PlusIcon, QuestionIcon, SaveIcon, SparklesIcon, UsersIcon,
} from '../icons';
import { useHelp } from '../components/help/HelpContext';

const guide = parseGuide(guideMarkdown);

// one icon per chapter, by its number (or its anchor when it has none)
const ICONS: Record<string, ComponentType<IconProps>> = {
  1: CheckCircleIcon,
  2: PlusIcon,
  3: SaveIcon,
  4: FolderIcon,
  5: ChartIcon,
  6: ImageIcon,
  7: EditIcon,
  8: UsersIcon,
  9: LinkIcon,
  10: GiftIcon,
  11: ArchiveIcon,
  12: QuestionIcon,
  'що-ми-просимо-перевірити-під-час-бета-тесту': ClipboardCheckIcon,
  'як-надіслати-відгук': ChatIcon,
};
const keyOf = (c: Chapter) => String(c.num ?? c.id);

function Text({ v, onAnchor }: { v: Inline[]; onAnchor: (anchor: string) => void }) {
  return (
    <>
      {v.map((i, k) => {
        if (i.t === 'text') return <Fragment key={k}>{i.v}</Fragment>;
        if (i.t === 'b') return <strong key={k} className="font-semibold text-gray-900"><Text v={i.v} onAnchor={onAnchor} /></strong>;
        if (i.t === 'code') return <code key={k} className="rounded bg-gray-100 px-1 py-0.5 text-[0.9em]">{i.v}</code>;
        const inside = i.href.startsWith('#');
        return (
          <a
            key={k}
            href={i.href}
            {...(inside ? { onClick: (e: React.MouseEvent) => { e.preventDefault(); onAnchor(i.href); } } : { target: '_blank', rel: 'noopener noreferrer' })}
            className="font-medium text-indigo-600 underline underline-offset-2 hover:text-indigo-800"
          >
            <Text v={i.v} onAnchor={onAnchor} />
          </a>
        );
      })}
    </>
  );
}

function Blocks({ blocks, onAnchor }: { blocks: Block[]; onAnchor: (anchor: string) => void }): ReactNode {
  return blocks.map((b, k) => {
    switch (b.t) {
      case 'h':
        return b.level === 3 ? (
          <h3 key={k} id={b.id} className="mt-7 scroll-mt-24 text-lg font-bold text-gray-900"><Text v={b.v} onAnchor={onAnchor} /></h3>
        ) : (
          <h4 key={k} id={b.id} className="mt-5 scroll-mt-24 font-bold text-gray-900"><Text v={b.v} onAnchor={onAnchor} /></h4>
        );
      case 'p':
        return <p key={k} className="mt-3 leading-relaxed text-gray-700"><Text v={b.v} onAnchor={onAnchor} /></p>;
      case 'quote':
        return (
          <p key={k} className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-sm leading-relaxed text-indigo-900">
            <Text v={b.v} onAnchor={onAnchor} />
          </p>
        );
      case 'list': {
        const List = b.ordered ? 'ol' : 'ul';
        return (
          <List key={k} className={`mt-3 space-y-1.5 pl-5 text-gray-700 ${b.ordered ? 'list-decimal' : 'list-disc'}`}>
            {b.items.map((it, j) => (
              <li key={j} className="leading-relaxed">
                <Text v={it.v} onAnchor={onAnchor} />
                {it.sub && <Blocks blocks={[it.sub]} onAnchor={onAnchor} />}
              </li>
            ))}
          </List>
        );
      }
      case 'images':
        return (
          <div key={k} className="no-scrollbar -mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:justify-center">
            {b.items.map((img) => (
              <img
                key={img.src}
                src={guideImage(img.src)}
                alt={img.alt}
                loading="lazy"
                width={393}
                height={852}
                className={`h-auto shrink-0 snap-center rounded-xl border border-gray-200 bg-gray-100 shadow-sm ${b.items.length > 1 ? 'w-[62%] sm:w-56' : 'w-[72%] sm:w-64 mx-auto'}`}
              />
            ))}
          </div>
        );
      case 'hr':
        return <hr key={k} className="my-6 border-gray-200" />;
    }
  });
}

/** «Посібник»: the user guide, a chapter at a time. `chapter` '' is the list of chapters. */
export function GuidePage({ chapter, onOpen, onClose }: { chapter: string; onOpen: (chapter: string) => void; onClose: () => void }) {
  const { t } = useTranslation('help');
  const help = useHelp();
  const current = useMemo(() => guide.chapters.find((c) => c.id === chapter) ?? null, [chapter]);
  const index = current ? guide.chapters.indexOf(current) : -1;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [chapter]);

  // a link to a chapter, or to a heading inside one
  const goTo = (anchor: string) => {
    const target = chapterOf(guide, anchor);
    if (!target) return;
    const id = decodeURIComponent(anchor.slice(1));
    if (target.id !== chapter) onOpen(target.id);
    if (id !== target.id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 50);
  };

  const back = (
    <button onClick={current ? () => onOpen('') : onClose} className="mb-3 flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-800">
      <ArrowLeftIcon className="h-4 w-4" />
      {current ? t('guide.toIndex') : t('guide.back')}
    </button>
  );

  if (!current) {
    const card = 'flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white p-3.5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50';
    const icon = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600';
    return (
      <div className="mx-auto max-w-xl animate-fade-in">
        {back}
        <h2 className="text-2xl font-bold text-gray-900">{t('guide.title')}</h2>
        <p className="mt-1 text-sm text-gray-500">{t('guide.subtitle')}</p>
        <ul className="mt-5 space-y-2.5">
          <li>
            <button onClick={help.openQuickStart} className={card}>
              <span className={icon}><SparklesIcon className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-gray-900">{t('footer.quickStart')}</span>
                <span className="block text-sm text-gray-500">{t('guide.quickStartNote')}</span>
              </span>
              <ChevronRightIcon className="h-5 w-5 shrink-0 text-gray-400" />
            </button>
          </li>
          {guide.chapters.map((c) => {
            const Icon = ICONS[keyOf(c)] ?? QuestionIcon;
            return (
              <li key={c.id}>
                <button onClick={() => onOpen(c.id)} className={card}>
                  <span className={icon}><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-gray-900">{c.title}</span>
                    <span className="block text-sm text-gray-500">{t(`guide.notes.${keyOf(c)}`, { defaultValue: '' })}</span>
                  </span>
                  <ChevronRightIcon className="h-5 w-5 shrink-0 text-gray-400" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const prev = guide.chapters[index - 1];
  const next = guide.chapters[index + 1];
  return (
    <article className="mx-auto max-w-xl animate-fade-in">
      {back}
      <h2 className="text-2xl font-bold text-gray-900">{current.title}</h2>
      <Blocks blocks={current.blocks} onAnchor={goTo} />
      <nav className="mt-10 grid grid-cols-2 gap-3">
        {prev ? (
          <button onClick={() => onOpen(prev.id)} className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white p-3 text-left text-sm hover:bg-indigo-50">
            <ArrowLeftIcon className="h-4 w-4 shrink-0 text-gray-400" />
            <span className="min-w-0"><span className="block text-xs text-gray-500">{t('guide.prev')}</span><span className="block font-semibold text-gray-900">{prev.title}</span></span>
          </button>
        ) : <span />}
        {next && (
          <button onClick={() => onOpen(next.id)} className="flex items-center justify-end gap-2 rounded-xl border border-gray-200 bg-white p-3 text-right text-sm hover:bg-indigo-50">
            <span className="min-w-0"><span className="block text-xs text-gray-500">{t('guide.next')}</span><span className="block font-semibold text-gray-900">{next.title}</span></span>
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-gray-400" />
          </button>
        )}
      </nav>
    </article>
  );
}
