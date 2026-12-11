// Partner sign-in (CP-13): the inbox and every hand-over need this deployment's partner access key. The key stays in
// this tab only (sessionStorage). Prototype: one shared key; a pilot needs an account per partner (proposal 14.4).
import { LockKeyhole } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Field, TextInput } from '@/core/ui';
import { hasPartnerKey, signIn } from '../lib/partner';
import { PartnerHeader } from './PartnerHeader';

/** Shows its children once this tab has a partner key; otherwise the sign-in form. */
export function PartnerGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation('partner');
  const [ok, setOk] = useState(hasPartnerKey);
  const [key, setKey] = useState('');
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  if (ok) return <>{children}</>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const good = await signIn(key.trim());
    setBusy(false);
    setWrong(!good);
    setOk(good);
  };
  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-10 pt-6">
      <PartnerHeader title={t('signin.title')} intro={t('signin.intro')} />
      <Card className="flex flex-col gap-4">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-primary-soft">
          <LockKeyhole aria-hidden className="h-6 w-6 text-primary" />
        </span>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label={t('signin.key')} hint={t('signin.hint')} error={wrong ? t('signin.wrong') : undefined}>
            {(p) => (
              <TextInput {...p} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
            )}
          </Field>
          <Button type="submit" disabled={busy || !key.trim()}>{t('signin.submit')}</Button>
        </form>
      </Card>
    </main>
  );
}
