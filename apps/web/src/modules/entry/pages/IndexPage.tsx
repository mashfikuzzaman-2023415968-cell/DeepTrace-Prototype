// S0 `/app`: looks like an ordinary notes app (FR-1.1). Everyday notes, search and folders; the one locked note is the
// way in. Nothing here hints at what the app is for. The notes are fixed strings: nothing is typed or stored here.
import { motion } from 'framer-motion';
import { Lock, Search } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Lang } from '@/core/contracts';
import { session } from '@/core/store';
import { useMotion } from '@/core/theme/motion';
import { Button, cx, date, num, Sheet } from '@/core/ui';
import { clearExitMark } from '../lib/session';

type Folder = 'all' | 'home' | 'study';
interface Note { id: string; folder: Exclude<Folder, 'all'>; tint: string; days: number }

// Days before today, so the dates always look fresh.
const NOTES: Note[] = [
  { id: 'bazar', folder: 'home', tint: 'bg-sun', days: 0 },
  { id: 'routine', folder: 'study', tint: 'bg-mint', days: 1 },
  { id: 'khichuri', folder: 'home', tint: 'bg-peach', days: 3 },
  { id: 'bills', folder: 'home', tint: 'bg-surface', days: 4 },
  { id: 'books', folder: 'study', tint: 'bg-primary-soft', days: 9 },
  { id: 'gift', folder: 'home', tint: 'bg-surface', days: 16 },
];
const FOLDERS: Folder[] = ['all', 'home', 'study'];
const DAY = 86_400_000;
const LOADED = Date.now(); // once per load, so dates do not shift between renders

/** Neutral landing. The locked note's Open goes to unlock when a PIN exists, else to the start of intake. */
export default function IndexPage() {
  const { t, i18n } = useTranslation('entry');
  const lang = i18n.language as Lang;
  const navigate = useNavigate();
  const m = useMotion();
  const [q, setQ] = useState('');
  const [folder, setFolder] = useState<Folder>('all');
  const [reading, setReading] = useState<Note | null>(null);

  const open = async () => {
    if (await session.hasPin()) return navigate('/app/unlock');
    clearExitMark();
    navigate('/app/start');
  };
  const text = (n: Note) => `${t(`notes.items.${n.id}.title`)} ${t(`notes.items.${n.id}.body`)}`.toLowerCase();
  const shown = NOTES.filter((n) => (folder === 'all' || n.folder === folder) && text(n).includes(q.trim().toLowerCase()));
  const when = (days: number) => date(LOADED - days * DAY, lang, { day: 'numeric', month: 'short' });

  return (
    <main className="mx-auto flex max-w-app flex-col gap-4 px-4 pb-10 pt-4">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="font-ui text-3xl font-semibold text-ink">{t('notes.title')}</h1>
        <span className="text-sm text-muted">{t('notes.count', { n: num(NOTES.length + 1, lang) })}</span>
      </div>

      <label className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 shadow-soft focus-within:border-edge">
        <Search aria-hidden className="h-4 w-4 text-muted" />
        <span className="sr-only">{t('notes.search')}</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('notes.search')}
          autoComplete="off"
          className="w-full bg-transparent py-2 text-base text-ink outline-none placeholder:text-muted"
        />
      </label>

      <div role="group" aria-label={t('notes.folders')} className="flex gap-2">
        {FOLDERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={folder === f}
            onClick={() => setFolder(f)}
            className={cx(
              'min-h-11 rounded-full px-4 text-sm font-medium transition-colors',
              folder === f ? 'bg-ink text-surface' : 'bg-surface text-ink shadow-soft hover:bg-primary-soft',
            )}
          >
            {t(`notes.folder.${f}`)}
          </button>
        ))}
      </div>

      <motion.ul variants={m.stagger} initial={m.reduced ? false : 'hidden'} animate="show" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <motion.li variants={m.reveal} className="col-span-2 sm:col-span-3">
          <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-4 shadow-soft">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-paper">
              <Lock aria-hidden className="h-5 w-5 text-ink" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{t('notes.locked')}</p>
              <p className="text-sm text-muted">{t('notes.lockedHint')}</p>
            </div>
            <Button variant="secondary" onClick={open}>
              {t('notes.open')}
            </Button>
          </div>
        </motion.li>
        {shown.map((n) => (
          <motion.li key={n.id} variants={m.reveal} layout>
            <button
              type="button"
              onClick={() => setReading(n)}
              aria-label={t(`notes.items.${n.id}.title`)}
              className={cx(
                'flex h-full min-h-36 w-full flex-col gap-1 rounded-card border border-line p-4 text-left shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-lift',
                n.tint,
              )}
            >
              <span className="font-semibold text-ink">{t(`notes.items.${n.id}.title`)}</span>
              <span className="line-clamp-4 whitespace-pre-line text-sm text-muted">{t(`notes.items.${n.id}.body`)}</span>
              <span className="mt-auto pt-2 text-xs text-muted">{when(n.days)}</span>
            </button>
          </motion.li>
        ))}
      </motion.ul>
      {shown.length === 0 && <p className="text-center text-muted">{t('notes.none')}</p>}

      <Sheet
        open={reading !== null}
        onOpenChange={(o) => !o && setReading(null)}
        title={reading ? t(`notes.items.${reading.id}.title`) : ''}
        description={reading ? when(reading.days) : undefined}
      >
        {reading && <p className="whitespace-pre-line text-ink">{t(`notes.items.${reading.id}.body`)}</p>}
      </Sheet>
    </main>
  );
}
