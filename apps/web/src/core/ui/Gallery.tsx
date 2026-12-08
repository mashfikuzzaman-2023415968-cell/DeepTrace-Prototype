// Gallery (dev only, /__gallery): every core/ui primitive on one page, in the current language, for visual checks
// at 360 to 1440 px. The router mounts it outside the shells, so it mounts its own Toaster.
import { Lock, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { RegistryLabel } from '../contracts';
import { useUi } from '../state/ui';
import { date, num } from './format';
import {
  Accordion, BottomActionBar, Button, Card, ChoiceChips, Dialog, EmptyState, EvidenceLabel, Field, IconButton, LanguageToggle,
  PageHeader, PinPad, PrototypeRibbon, Reveal, Sheet, SimulatedBadge, Skeleton, StatusBadge, Stepper, Tabs, TextArea, TextInput,
  Toaster, Toggle, type ButtonVariant,
} from './index';

// Every section in page order: its anchor id, the gallery string of its title, and the export a builder imports.
const SECTIONS = [
  ['tokens', 'tokens', 'tokens.css'], ['type', 'type', 'tokens.css'], ['buttons', 'buttons', 'Button'],
  ['icon-button', 'iconButton', 'IconButton'], ['cards', 'cards', 'Card'], ['chips', 'chips', 'ChoiceChips'],
  ['fields', 'fields', 'Field · TextInput · TextArea'], ['toggle', 'toggle', 'Toggle'], ['tabs', 'tabs', 'Tabs'],
  ['accordion', 'accordion', 'Accordion'], ['stepper', 'stepper', 'Stepper'], ['sheet', 'sheet', 'Sheet'],
  ['dialog', 'dialog', 'Dialog'], ['empty', 'empty', 'EmptyState'], ['skeleton', 'skeleton', 'Skeleton'],
  ['reveal', 'reveal', 'Reveal'], ['badges', 'badges', 'StatusBadge · SimulatedBadge'], ['labels', 'labels', 'EvidenceLabel'],
  ['toast', 'toast', 'Toaster'], ['pin', 'pin', 'PinPad'],
] as const;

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

function Section({ id, title, name, children }: { id: string; title: string; name: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`${id}-title`} className="font-display text-2xl font-semibold text-ink md:text-[32px]">
          {title}
        </h2>
        <code className="break-all font-mono text-xs text-muted">{name}</code>
      </div>
      {children}
    </section>
  );
}

function DialogDemo() {
  const { t } = useTranslation('core');
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {t('gallery.openDialog')}
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={t('gallery.dialogTitle')}
        description={t('gallery.dialogBody')}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>{t('gallery.stay')}</Button>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t('exit')}
            </Button>
          </>
        }
      />
    </>
  );
}

function StepperDemo() {
  const { t } = useTranslation('core');
  const [step, setStep] = useState(1);
  const steps = [1, 2, 3, 4].map((n) => t(`gallery.step${n}`));
  return (
    <Card className="flex flex-col gap-5">
      <Stepper steps={steps} current={step} />
      <div className="flex justify-between">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          {t('back')}
        </Button>
        <Button disabled={step === steps.length - 1} onClick={() => setStep((s) => s + 1)}>
          {t('next')}
        </Button>
      </div>
    </Card>
  );
}

function TabsDemo() {
  const { t } = useTranslation('core');
  const g = (k: string) => t(`gallery.${k}`);
  return (
    <Tabs
      label={g('tabs')}
      defaultValue="one"
      tabs={[
        { value: 'one', label: g('tokens'), content: <p className="font-ui text-base text-ink">{g('tabPanel')}</p> },
        { value: 'two', label: g('type'), content: <p className="font-ui text-base text-ink">{g('reassure')}</p> },
        { value: 'three', label: g('buttons'), content: <p className="font-ui text-base text-ink">{g('privacy')}</p> },
      ]}
    />
  );
}

function AccordionDemo() {
  const { t } = useTranslation('core');
  const g = (k: string) => t(`gallery.${k}`);
  return (
    <Accordion
      items={[
        { value: 'who', title: g('question'), body: g('privacy') },
        { value: 'link', title: g('fieldLabel'), body: g('fieldHint') },
        { value: 'pin', title: g('pin'), body: g('pinHint') },
      ]}
    />
  );
}

function ToggleDemo() {
  const { t } = useTranslation('core');
  const [on, setOn] = useState(false);
  return (
    <Card>
      <Toggle checked={on} onCheckedChange={setOn} label={t('gallery.toggleLabel')} description={t('gallery.toggleBody')} />
    </Card>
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
      <div className="mx-auto flex max-w-site flex-col gap-10 px-4 pb-40 py-6 md:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-app text-base text-muted">{g('intro')}</p>
          <LanguageToggle />
        </div>
        <PageHeader title={g('title')} subtitle={g('header')} onBack={() => history.back()} />

        <nav aria-label={g('jump')} className="flex flex-wrap gap-x-3 gap-y-1">
          {SECTIONS.map(([id, key]) => (
            <a key={id} href={`#${id}`} className="rounded-input px-1 py-2 font-ui text-sm text-primary underline underline-offset-4">
              {g(key)}
            </a>
          ))}
        </nav>

        <div className="grid gap-10 lg:grid-cols-2">
          <Section id="tokens" title={g('tokens')} name="tokens.css">
            <div className="grid grid-cols-2 gap-2 xs:grid-cols-3 md:grid-cols-4">
              {SWATCHES.map(([name, cls]) => (
                <div key={name} className="flex items-center gap-2">
                  <span className={`h-8 w-8 shrink-0 rounded-input border border-line ${cls}`} />
                  <code className="break-all text-xs">{name}</code>
                </div>
              ))}
            </div>
          </Section>

          <Section id="type" title={g('type')} name="tokens.css">
            <p className="font-display text-[38px] font-bold leading-tight md:text-[72px]">{num(12345, lang)}</p>
            <p className="font-display text-[30px] font-semibold leading-tight">{g('reassure')}</p>
            <p className="text-base">{g('privacy')}</p>
            <p className="text-sm text-muted">{date('2026-12-14T09:00:00+06:00', lang)}</p>
          </Section>

          <Section id="buttons" title={g('buttons')} name="Button">
            <div className="flex flex-wrap gap-2">
              {VARIANTS.map((v) => (
                <Button key={v} variant={v}>
                  {v === 'ink' ? t('exit') : v === 'danger' ? t('delete') : v === 'ghost' ? t('notNow') : v === 'secondary' ? t('back') : t('next')}
                </Button>
              ))}
              <Button disabled>{t('next')}</Button>
            </div>
          </Section>

          <Section id="icon-button" title={g('iconButton')} name="IconButton">
            <p className="text-sm text-muted">{g('iconBody')}</p>
            <div className="flex flex-wrap items-center gap-2">
              <IconButton label={t('search')} variant="secondary">
                <Search aria-hidden size={22} />
              </IconButton>
              <IconButton label={t('search')}>
                <Search aria-hidden size={22} />
              </IconButton>
              <IconButton label={t('exit')} variant="ink">
                <Search aria-hidden size={22} />
              </IconButton>
              <IconButton label={t('search')} variant="secondary" disabled>
                <Search aria-hidden size={22} />
              </IconButton>
            </div>
          </Section>

          <Section id="cards" title={g('cards')} name="Card">
            <Card interactive>
              <p className="font-display text-xl font-semibold">{g('reassure')}</p>
              <p className="mt-2 text-muted">{g('privacy')}</p>
            </Card>
          </Section>

          <Section id="chips" title={g('chips')} name="ChoiceChips">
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

          <Section id="fields" title={g('fields')} name="Field · TextInput · TextArea">
            <Field label={g('fieldLabel')} hint={g('fieldHint')} error={link && !/^https?:\/\//.test(link) ? g('fieldError') : undefined}>
              {(p) => <TextInput {...p} value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" autoCapitalize="off" autoComplete="off" />}
            </Field>
            <Field label={t('gallery.textAreaLabel')} hint={t('gallery.textAreaHint')}>
              {(p) => <TextArea {...p} rows={3} autoComplete="off" />}
            </Field>
          </Section>

          <Section id="toggle" title={g('toggle')} name="Toggle">
            <ToggleDemo />
          </Section>

          <Section id="tabs" title={g('tabs')} name="Tabs">
            <TabsDemo />
          </Section>

          <Section id="accordion" title={g('accordion')} name="Accordion">
            <AccordionDemo />
          </Section>

          <Section id="stepper" title={g('stepper')} name="Stepper">
            <StepperDemo />
          </Section>

          <Section id="sheet" title={g('sheet')} name="Sheet">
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

          <Section id="dialog" title={g('dialog')} name="Dialog">
            <DialogDemo />
          </Section>

          <Section id="empty" title={g('empty')} name="EmptyState">
            <Card className="p-0">
              <EmptyState
                icon={<Lock aria-hidden size={26} />}
                title={g('emptyTitle')}
                body={g('emptyBody')}
                action={<Button variant="secondary">{g('emptyAction')}</Button>}
              />
            </Card>
          </Section>

          <Section id="skeleton" title={g('skeleton')} name="Skeleton">
            <Card className="flex flex-col gap-3">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-24 w-full" />
            </Card>
            <p className="text-sm text-muted">{g('skeletonBody')}</p>
          </Section>

          <Section id="reveal" title={g('reveal')} name="Reveal">
            <p className="text-sm text-muted">{g('revealBody')}</p>
            <Reveal className="rounded-card bg-surface p-4 shadow-soft">
              <p className="font-display text-xl font-semibold">{g('reassure')}</p>
            </Reveal>
            <Reveal className="rounded-card bg-surface p-4 shadow-soft">
              <p className="text-muted">{g('privacy')}</p>
            </Reveal>
          </Section>

          <Section id="badges" title={g('badges')} name="StatusBadge · SimulatedBadge">
            <div className="flex flex-wrap gap-2">
              <StatusBadge tone="success">{t('status.sealed')}</StatusBadge>
              <StatusBadge tone="info">{t('status.sent')}</StatusBadge>
              <StatusBadge tone="warn">{t('status.pending')}</StatusBadge>
              <StatusBadge tone="danger">{t('status.error')}</StatusBadge>
              <StatusBadge>{t('locked')}</StatusBadge>
              <SimulatedBadge />
            </div>
          </Section>

          <Section id="labels" title={g('labels')} name="EvidenceLabel">
            <div className="flex flex-wrap gap-2">
              {LABELS.map((l) => (
                <EvidenceLabel key={l} label={l} />
              ))}
            </div>
          </Section>

          <Section id="toast" title={g('toast')} name="Toaster">
            <Button variant="secondary" onClick={() => toast(g('toastText'), 'success')}>
              {g('showToast')}
            </Button>
          </Section>

          <Section id="pin" title={g('pin')} name="PinPad">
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
