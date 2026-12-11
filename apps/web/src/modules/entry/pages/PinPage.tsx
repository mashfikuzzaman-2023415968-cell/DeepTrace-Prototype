// `/app/pin`: choose a PIN, confirm it, get a case code (FR-1.4). No name; an optional contact channel, default "none".
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Case } from '@/core/contracts';
import { caseStore, session } from '@/core/store';
import { useUi } from '@/core/state/ui';
import { Button, Card, ChoiceChips, Field, PinPad, TextInput } from '@/core/ui';
import { Step } from '../components/Step';
import { afterUnlock } from '../lib/session';

type Channel = Case['contact']['channel'];
const CHANNELS: Channel[] = ['none', 'sms', 'whatsapp', 'email'];

/** Choose, confirm, then show the case code. A PIN that already exists sends the person to unlock instead. */
export default function PinPage() {
  const { t } = useTranslation('entry');
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [code, setCode] = useState<string | null>(null);
  const [channel, setChannel] = useState<Channel>('none');
  const [contact, setContact] = useState('');

  useEffect(() => {
    // A PIN already exists: this screen would only fail. Go on, or unlock first.
    session.hasPin().then((has) => { if (has) navigate(session.isUnlocked() ? '/app/situation' : '/app/unlock', { replace: true }); });
  }, [navigate]);

  const submit = async (pin: string) => {
    if (first === null) {
      setFirst(pin);
      setError(undefined);
      return true;
    }
    if (pin !== first) {
      setFirst(null);
      setError(t('pin.mismatch'));
      return false;
    }
    await session.setPin(pin); // also unlocks
    afterUnlock();
    setCode((await caseStore.createCase(lang)).code);
    return true;
  };

  const finish = async () => {
    // Saved only if the person chose a channel; the default stays "none" as createCase wrote it.
    if (channel !== 'none') await caseStore.updateCase({ contact: { channel, value: contact.trim() || undefined } });
    navigate('/app/situation', { replace: true });
  };

  if (code) {
    return (
      <Step
        title={t('pin.codeTitle')}
        subtitle={t('pin.codeBody')}
        back={false}
        actions={<Button block onClick={finish}>{t('pin.continue')}</Button>}
      >
        <Card className="p-6 text-center font-display text-4xl tracking-wider text-ink">{code}</Card>
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-lg text-ink">{t('pin.contactQ')}</h2>
          <p className="text-sm text-muted">{t('pin.contactHint')}</p>
          {/* "No contact" is the default; Skip returns to it, like every other intake question */}
          <ChoiceChips<Channel>
            label={t('pin.contactQ')}
            value={channel}
            onChange={setChannel}
            onSkip={() => setChannel('none')}
            options={CHANNELS.map((v) => ({ value: v, label: t(`pin.contact_${v}`) }))}
          />
        </section>
        {channel !== 'none' && (
          <Field label={t('pin.contactValue')} hint={t('pin.contactValueHint')}>
            {(c) => <TextInput {...c} value={contact} maxLength={100} autoComplete="off" onChange={(e) => setContact(e.target.value)} />}
          </Field>
        )}
      </Step>
    );
  }
  return (
    <Step title={t('pin.title')} subtitle={t('pin.body')}>
      {/* key: a fresh pad (empty dots) for the confirm round */}
      <PinPad key={first === null ? 'choose' : 'confirm'} label={first === null ? t('pin.choose') : t('pin.confirm')} error={error} onSubmit={submit} />
    </Step>
  );
}
