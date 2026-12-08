// ContextFields: the optional details of where the survivor saw it (FR-3.3): link, platform, account, first seen,
// caption. Every field may stay empty, and the platform chips offer Skip (every question has Skip or Not now).
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Platform } from '@/core/contracts';
import { ChoiceChips, cx, Field, TextInput } from '@/core/ui';
import { isLink, type ContextInput } from '../lib/seal';

const PLATFORMS: Platform[] = ['facebook', 'telegram', 'whatsapp', 'imo', 'instagram', 'tiktok', 'x', 'website', 'other'];
/** The core text input's look, for the one control it does not cover (a longer text). */
const INPUT = 'min-h-11 w-full rounded-input border border-edge bg-surface px-3 py-2 font-ui text-base text-ink aria-[invalid=true]:border-danger';

/** A question above chips: the chips carry their own accessible name, so this is only its visible label. */
function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="font-ui text-base font-medium text-ink">{label}</p>
      {children}
    </div>
  );
}

interface ContextFieldsProps {
  value: ContextInput;
  onChange: (next: ContextInput) => void;
  /** Whether the link must be given before sealing (the "add a link only" flow). */
  linkRequired: boolean;
}

/** The five optional fields. */
export function ContextFields({ value, onChange, linkRequired }: ContextFieldsProps) {
  const { t } = useTranslation('seal');
  const set = (patch: Partial<ContextInput>) => onChange({ ...value, ...patch });

  return (
    <div className="flex flex-col gap-5">
      <Field label={t('ctx.link')} hint={t('ctx.linkHint')} error={value.url && !isLink(value.url) ? t('ctx.linkError') : undefined}>
        {(p) => (
          <TextInput
            {...p}
            type="url"
            inputMode="url"
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
            required={linkRequired}
            value={value.url}
            onChange={(e) => set({ url: e.target.value })}
          />
        )}
      </Field>
      <Group label={t('ctx.platform')}>
        <ChoiceChips<Platform>
          label={t('ctx.platform')}
          value={value.platform}
          onChange={(platform) => set({ platform })}
          onSkip={() => set({ platform: null })}
          options={PLATFORMS.map((p) => ({ value: p, label: t(`platform.${p}`) }))}
        />
      </Group>
      <Field label={t('ctx.account')} hint={t('ctx.accountHint')}>
        {(p) => (
          <TextInput {...p} autoCapitalize="off" autoComplete="off" spellCheck={false} value={value.account} onChange={(e) => set({ account: e.target.value })} />
        )}
      </Field>
      <Field label={t('ctx.firstSeen')}>
        {(p) => <TextInput {...p} type="date" value={value.firstSeen} onChange={(e) => set({ firstSeen: e.target.value })} />}
      </Field>
      <Field label={t('ctx.caption')} hint={t('ctx.captionHint')}>
        {(p) => (
          <textarea {...p} rows={3} className={cx(INPUT, 'resize-y')} value={value.caption} onChange={(e) => set({ caption: e.target.value })} />
        )}
      </Field>
    </div>
  );
}
