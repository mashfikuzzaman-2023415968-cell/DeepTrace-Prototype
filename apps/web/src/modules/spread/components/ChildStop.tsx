// The child-content stop's toggle (FR-5.9, proposal 6.8 step 2): if the case involves someone under 18, nothing more
// is processed and the app goes to the child path (lib/useChildStop.ts). The answer is never stored.
import { useTranslation } from 'react-i18next';
import { useUi } from '@/core/state/ui';
import { Toggle } from '@/core/ui';

/** "This involves someone under 18": off until the person turns it on (never pre-ticked). Turning it on stops here. */
export function ChildStopToggle() {
  const { t } = useTranslation('spread');
  const setUnder18 = useUi((s) => s.setUnder18);
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <Toggle checked={false} onCheckedChange={(on) => on && setUnder18(true)} label={t('child.toggle')} description={t('child.hint')} />
    </div>
  );
}
