// /app/threat, B1 and B3 (FR-13.1, FR-13.3, proposal 6.5): tap what is happening; "already paid" gets the Bangladesh
// Bank card and "it is not your fault"; seal the threats; then offer to add each account to the registry.
import { Fingerprint, HeartHandshake, Phone } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getModuleApi } from '@/core/module';
import { useUi } from '@/core/state/ui';
import { Button, Card, ChoiceChips, EvidenceLabel, num } from '@/core/ui';
import { LinkButton, Page } from '../components/bits';
import { telLabel } from '../lib/format';
import { platformName } from '../lib/data';
import type { LegalApi } from '../lib/plan';
import { addSurvivorReported, inRegistry, threatAccounts, type ThreatAccount, type ThreatKind } from '../lib/store';
import { useThreat } from '../lib/useThreat';

type Choice = ThreatKind | 'paid';
const CHOICES: Choice[] = ['share', 'money', 'more', 'paid'];

/** `/app/threat`. */
export default function ThreatPage() {
  const { t } = useTranslation(['threat', 'core']);
  const lang = useUi((s) => s.lang);
  const navigate = useNavigate();
  const { data, save } = useThreat();
  if (!data) return null;

  const { ext } = data;
  const value: Choice[] = [...(ext.kinds ?? []), ...(ext.paid ? (['paid'] as const) : [])];
  const choose = (v: Choice[]) => void save({ kinds: v.filter((c): c is ThreatKind => c !== 'paid'), paid: v.includes('paid') });
  const accounts = threatAccounts(data.evidence);
  const money = !!ext.paid || !!ext.kinds?.some((k) => k !== 'share');
  const sealed = data.evidence.length;

  return (
    <Page
      title={t('intake.title')}
      subtitle={t('intake.subtitle')}
      actions={
        <>
          <Button block onClick={() => navigate('/app/threat/safety')}>{t('core:next')}</Button>
          <Button block variant="ghost" onClick={() => navigate('/app/home')}>{t('core:notNow')}</Button>
        </>
      }
    >
      <ChoiceChips<Choice>
        multiple
        label={t('intake.label')}
        value={value}
        onChange={choose}
        onSkip={() => choose([])}
        options={CHOICES.map((c) => ({ value: c, label: t(`intake.${c}`) }))}
      />

      {ext.paid && <PaidCard />}

      <Card className="flex flex-col gap-3 p-4 md:p-5">
        <div className="flex items-start gap-3">
          <Fingerprint aria-hidden size={24} className="mt-0.5 shrink-0 text-primary" />
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-lg font-semibold leading-snug text-ink md:text-xl">{t('seal.title')}</h2>
            <p className="font-ui text-base text-ink">{t('seal.body')}</p>
            <p className="font-ui text-sm text-muted">
              {sealed ? t('seal.count', { count: sealed, n: num(sealed, lang) }) : t('seal.none')}
            </p>
          </div>
        </div>
        {/* Sara's seal page seals these as kind "message" with source "threat". */}
        <LinkButton to="/app/seal?source=threat" variant="secondary" className="sm:self-start">
          {t('seal.action')}
        </LinkButton>
      </Card>

      {accounts.map((a) => (
        <AccountOffer key={`${a.platform}|${a.account}`} account={a} added={inRegistry(data.registry, a.platform, a.account)} money={money} />
      ))}
    </Page>
  );
}

/** "I already paid or sent" (S4): it is not your fault (Appendix C), stop now, and the Bangladesh Bank hotline [12]. */
function PaidCard() {
  const { t } = useTranslation('threat');
  const lang = useUi((s) => s.lang);
  const n = getModuleApi<LegalApi>('legal')?.service('bangladesh-bank')?.number;
  return (
    <section data-testid="paid-card" className="flex flex-col gap-3 rounded-card border border-primary bg-primary-soft p-4 md:p-5">
      <div className="flex items-start gap-3">
        <HeartHandshake aria-hidden size={24} className="mt-0.5 shrink-0 text-primary" />
        <div className="flex flex-col gap-1 font-ui text-base text-primary">
          <p className="font-display text-lg font-semibold leading-snug md:text-xl">{t('paid.fault')}</p>
          <p>{t('paid.body')}</p>
          <p>{t('paid.bank')}</p>
        </div>
      </div>
      {n && (
        // tel: keeps ASCII digits; the label shows them in the reader's script.
        <LinkButton to={`tel:${n}`} block className="sm:w-auto sm:self-start">
          <Phone aria-hidden size={18} />
          {t('call', { n: telLabel(n, lang) })}
        </LinkButton>
      )}
    </section>
  );
}

/** B3, on return from sealing: one offer per account seen in the threats. Exactly one label: Survivor-reported. */
function AccountOffer({ account, added, money }: { account: ThreatAccount; added: boolean; money: boolean }) {
  const { t } = useTranslation('threat');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const add = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await addSurvivorReported(account, money); // the store emits registry:changed, which redraws this card as added
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };
  return (
    <Card data-testid="registry-offer" className="flex flex-col gap-3 p-4 md:p-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-lg font-semibold leading-snug text-ink">{t('registry.title')}</h2>
        <p className="break-all font-ui text-base text-ink">
          {account.account} · {platformName(account.platform)}
        </p>
        <p className="font-ui text-sm text-muted">{t('registry.body')}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {added ? (
          <>
            <EvidenceLabel label="survivor_reported" />
            <span className="font-ui text-sm text-muted">{t('registry.added')}</span>
          </>
        ) : (
          <Button variant="secondary" disabled={busy} onClick={() => void add()}>{t('registry.add')}</Button>
        )}
      </div>
      {failed && <p role="alert" className="font-ui text-sm text-danger">{t('registry.failed')}</p>}
    </Card>
  );
}
