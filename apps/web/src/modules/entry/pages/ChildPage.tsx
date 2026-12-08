// `/app/child`: the child path (FR-2.2, rule R2). It WRITES NOTHING: no store call, no storage, no upload prompt.
import { useTranslation } from 'react-i18next';
import { quickExit } from '@/core/shells/QuickExit';
import { Button, Card } from '@/core/ui';
import { Step } from '../components/Step';

/** Numbers named in the proposal; tel: links keep ASCII digits. */
const LINES = [
  { key: 'child.c1098', tel: '1098' },
  { key: 'child.c109', tel: '109' },
  { key: 'child.c999', tel: '999' },
  { key: 'child.pcsw', tel: '01320000888' },
] as const;

/** Calm explanation, who can help, a trusted-adult prompt, and "we are not saving anything". */
export default function ChildPage() {
  const { t } = useTranslation('entry');
  return (
    <Step
      title={t('child.title')}
      subtitle={t('child.body')}
      back={false}
      actions={<Button variant="ink" block onClick={quickExit}>{t('child.leave')}</Button>}
    >
      <section className="flex flex-col gap-2">
        <h2 className="font-display text-xl text-ink">{t('child.helpTitle')}</h2>
        {LINES.map((l) => (
          <a key={l.tel} href={`tel:${l.tel}`} className="flex min-h-12 items-center rounded-input border border-edge bg-surface px-4 text-ink">
            {t(l.key)}
          </a>
        ))}
        <p className="text-sm text-muted">{t('child.takeItDown')}</p>
      </section>
      <Card className="p-4">{t('child.trusted')}</Card>
      <p className="font-semibold text-primary">{t('child.notSaving')}</p>
    </Step>
  );
}
