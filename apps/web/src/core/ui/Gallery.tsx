// Gallery (dev only, /__gallery): every core/ui primitive on one page, in the current language, for visual checks
// at 360 to 1440 px. The router mounts it outside the shells, so it mounts its own Toaster.
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { RegistryLabel } from '../contracts';
import { useUi } from '../state/ui';
import { BottomActionBar } from './BottomActionBar';
import { Button, type ButtonVariant } from './Button';
import { Card } from './Card';
import { ChoiceChips } from './ChoiceChips';
import { EvidenceLabel } from './EvidenceLabel';
import { Field, TextInput } from './Field';
import { date, num } from './format';
import { LanguageToggle } from './LanguageToggle';
import { PageHeader } from './PageHeader';
import { PinPad } from './PinPad';
import { PrototypeRibbon } from './PrototypeRibbon';
import { Sheet } from './Sheet';
import { SimulatedBadge } from './SimulatedBadge';
import { StatusBadge } from './StatusBadge';
import { Toaster } from './Toast';

// Token names are code identifiers, shown as-is for designers.
const SWATCHES = [
  ['paper', 'bg-paper'], ['surface', 'bg-surface'], ['ink', 'bg-ink'], ['ink-muted', 'bg-muted'], ['line', 'bg-line'],
  ['edge', 'bg-edge'], ['primary', 'bg-primary'], ['primary-hover', 'bg-primary-hover'], ['primary-soft', 'bg-primary-soft'],
  ['night', 'bg-night'], ['night-muted', 'bg-night-muted'], ['accent', 'bg-accent'], ['accent-ink', 'bg-accent-ink'],
  ['danger', 'bg-danger'], ['warn-bg', 'bg-[var(--warn-bg)]'], ['danger-bg', 'bg-[var(--danger-bg)]'],
] as const;
const VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'ghost', 'danger', 'ink'];
const LABELS: RegistryLabel[] = ['observed', 'survivor_reported', 'reported', 'officially_verified'];
const DEMO_PIN = '2468'; // fictional demo PIN (CLAUDE.md); the gallery checks nothing real

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-2xl font-semibold text-ink md:text-[32px]">{title}</h2>
      {children}
    </section>
  );
}

/** The dev-only primitive gallery. */
export default function Gallery() {
  const { t } = useTranslation('core');
  const lang = useUi((s) => s.lang);
  const toast = useUi((s) => s.toast);
  const [who, setWho] = useState<'known' | 'stranger' | 'unsure' | null>(null);
  const [many, setMany] = useState<string[]>([]);
  const [link, setLink] = useState('');
  const [sheet, setSheet] = useState(false);
  const g = (k: string) => t(`gallery.${k}`);

  return (
    <div className="min-h-dvh bg-paper font-ui text-ink">
      <PrototypeRibbon />
      <div className="mx-auto flex max-w-site flex-col gap-10 px-4 py-6 md:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-app text-base text-muted">{g('intro')}</p>
          <LanguageToggle />
        </div>
        <PageHeader title={g('title')} subtitle={g('header')} onBack={() => history.back()} />

        <div className="grid gap-10 lg:grid-cols-2">
          <Section title={g('tokens')}>
            <div className="grid grid-cols-2 gap-2 xs:grid-cols-3 md:grid-cols-4">
              {SWATCHES.map(([name, cls]) => (
                <div key={name} className="flex items-center gap-2">
                  <span className={`h-8 w-8 shrink-0 rounded-input border border-line ${cls}`} />
                  <code className="break-all text-xs">{name}</code>
                </div>
              ))}
            </div>
          </Section>

          <Section title={g('type')}>
            <p className="font-display text-[38px] font-bold leading-tight md:text-[72px]">{num(12345, lang)}</p>
            <p className="font-display text-[30px] font-semibold leading-tight">{g('reassure')}</p>
            <p className="text-base">{g('privacy')}</p>
            <p className="text-sm text-muted">{date('2026-12-14T09:00:00+06:00', lang)}</p>
          </Section>

          <Section title={g('buttons')}>
            <div className="flex flex-wrap gap-2">
              {VARIANTS.map((v) => (
                <Button key={v} variant={v}>
                  {v === 'ink' ? t('exit') : v === 'danger' ? t('delete') : v === 'ghost' ? t('notNow') : v === 'secondary' ? t('back') : t('next')}
                </Button>
              ))}
              <Button disabled>{t('next')}</Button>
            </div>
          </Section>

          <Section title={g('cards')}>
            <Card interactive>
              <p className="font-display text-xl font-semibold">{g('reassure')}</p>
              <p className="mt-2 text-muted">{g('privacy')}</p>
            </Card>
          </Section>

          <Section title={g('chips')}>
            <p className="font-medium">{g('question')}</p>
            <ChoiceChips
              label={g('question')}
              value={who}
              onChange={setWho}
              onSkip={() => setWho(null)}
              options={[
                { value: 'known', label: g('optKnown') },
                { value: 'stranger', label: g('optStranger') },
                { value: 'unsure', label: g('optUnsure') },
              ]}
            />
            <ChoiceChips
              multiple
              label={g('labels')}
              value={many}
              onChange={setMany}
              options={LABELS.map((l) => ({ value: l, label: t(`label.${l}`) }))}
            />
          </Section>

          <Section title={g('fields')}>
            <Field label={g('fieldLabel')} hint={g('fieldHint')} error={link && !/^https?:\/\//.test(link) ? g('fieldError') : undefined}>
              {(p) => <TextInput {...p} value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" autoCapitalize="off" autoComplete="off" />}
            </Field>
          </Section>

          <Section title={g('badges')}>
            <div className="flex flex-wrap gap-2">
              <StatusBadge tone="success">{t('status.sealed')}</StatusBadge>
              <StatusBadge tone="info">{t('status.sent')}</StatusBadge>
              <StatusBadge tone="warn">{t('status.pending')}</StatusBadge>
              <StatusBadge tone="danger">{t('status.error')}</StatusBadge>
              <StatusBadge>{t('locked')}</StatusBadge>
              <SimulatedBadge />
            </div>
          </Section>

          <Section title={g('labels')}>
            <div className="flex flex-wrap gap-2">
              {LABELS.map((l) => (
                <EvidenceLabel key={l} label={l} />
              ))}
            </div>
          </Section>

          <Section title={g('sheet')}>
            <Button variant="secondary" onClick={() => setSheet(true)}>
              {g('openSheet')}
            </Button>
            <Sheet
              open={sheet}
              onOpenChange={setSheet}
              title={g('reassure')}
              description={g('privacy')}
              footer={
                <>
                  <Button block onClick={() => setSheet(false)}>{t('done')}</Button>
                  <Button block variant="ghost" onClick={() => setSheet(false)}>{t('notNow')}</Button>
                </>
              }
            />
          </Section>

          <Section title={g('toast')}>
            <Button variant="secondary" onClick={() => toast(g('toastText'), 'success')}>
              {g('showToast')}
            </Button>
          </Section>

          <Section title={g('pin')}>
            <p className="text-sm text-muted">{g('pinHint')}</p>
            <Card>
              <PinPad
                onSubmit={(pin) => {
                  const ok = pin === DEMO_PIN;
                  if (ok) toast(g('pinOk'), 'success');
                  return ok;
                }}
              />
            </Card>
          </Section>
        </div>
      </div>
      <BottomActionBar>
        <Button block>{t('next')}</Button>
        <Button block variant="ghost">{t('notNow')}</Button>
      </BottomActionBar>
      <Toaster />
    </div>
  );
}
