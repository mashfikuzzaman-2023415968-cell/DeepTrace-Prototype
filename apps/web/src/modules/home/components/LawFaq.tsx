// "Questions" in Know the law (Guided Clarity spec 8): the common questions as a searchable list of expandable answers.
// The answers are fixed text from proposal section 9 (no AI writes them), each with its sources, checked date, review
// status, and a link to the law itself or to who does what. Search works in either script (law.ts `matches`).
import { ArrowRight, MessageCircleQuestion, Search } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Field, num, TextInput } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { FAQ, matches } from '../law';
import { Disclosure, ExpandAll } from './Disclosure';
import { toggleIn } from '../sets';
import { FactMeta } from './LawActs';
import { useOptionalLawMate } from './LawMateContext';
import { Source } from './Source';

/** The questions. `onRead` opens a law section; `onTab` switches view (who does what). */
export function LawFaq({ onRead, onTab }: { onRead: (section: string) => void; onTab: (tab: string) => void }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const mate = useOptionalLawMate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Set<string>>(new Set([FAQ[0].id]));
  const shown = FAQ.filter((f) => matches(`${t(`law.faq.${f.id}.q`)} ${t(`law.faq.${f.id}.a`)}`, q));
  const allOpen = shown.length > 0 && shown.every((f) => open.has(f.id));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-xl font-semibold text-ink md:text-2xl">{t('law.faq.title')}</h3>
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <Field label={t('law.gc.faq.search')} className="md:max-w-md md:flex-1">
          {(c) => (
            <div className="relative">
              <Search aria-hidden size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <TextInput {...c} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('law.gc.faq.ph')} className="pl-10" data-testid="faq-search" />
            </div>
          )}
        </Field>
        {shown.length > 0 && <ExpandAll allOpen={allOpen} onOpen={() => setOpen(new Set(shown.map((f) => f.id)))} onClose={() => setOpen(new Set())} openLabel={t('law.gc.res.expandAll')} closeLabel={t('law.gc.res.collapseAll')} />}
      </div>
      <p aria-live="polite" className="text-sm text-muted" data-testid="faq-count">{t('law.gc.faq.count', { n: num(shown.length, lang), total: num(FAQ.length, lang) })}</p>

      {shown.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-edge bg-surface p-5">
          <p className="text-base text-ink">{t('law.gc.faq.empty')}</p>
          <span className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setQ('')} className="inline-flex min-h-11 items-center rounded-full border border-edge px-4 font-semibold text-primary hover:bg-primary-soft">{t('law.gc.faq.clear')}</button>
            {mate && <button type="button" onClick={mate.openPanel} className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 font-semibold text-surface hover:bg-primary-hover">{t('law.gc.askMate')}</button>}
          </span>
        </div>
      ) : (
        <ul className="grid gap-2.5 lg:grid-cols-2 lg:items-start" data-testid="faq-questions">
          {shown.map((f) => (
            <li key={f.id}>
              <Disclosure
                open={open.has(f.id)}
                onToggle={() => setOpen((o) => toggleIn(o, f.id))}
                header={
                  <span className="flex items-start gap-2.5">
                    <MessageCircleQuestion aria-hidden size={20} className="mt-0.5 shrink-0 text-primary" />
                    <span className="font-semibold leading-snug text-ink">{t(`law.faq.${f.id}.q`)}</span>
                  </span>
                }
              >
                <div className="flex flex-col gap-2" data-faq-answer={f.id}>
                  <p className="text-base text-ink">{t(`law.faq.${f.id}.a`)}</p>
                  <span className="flex flex-wrap gap-x-3 gap-y-1">{f.refs.map((n) => <Source key={n} n={n} />)}</span>
                  <FactMeta />
                  {(f.section || f.tab) && (
                    <button
                      type="button"
                      onClick={() => (f.section ? onRead(f.section) : onTab(f.tab ?? 'who'))}
                      className="inline-flex min-h-11 items-center gap-1 self-start font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      {t(f.section ? 'law.faq.toLaw' : 'law.faq.toWho')}
                      <ArrowRight aria-hidden size={16} />
                    </button>
                  )}
                </div>
              </Disclosure>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
