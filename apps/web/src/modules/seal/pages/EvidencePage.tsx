// /app/evidence: what is sealed on this phone, newest first. A small picture only for items the check called `safe`,
// and only while "Show pictures" is on; a neutral tile for everything else (spec 8.1, spec 6.3 rule 7).
import { Check, ChevronRight, ImageOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { EvidenceItem } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { BottomActionBar, Button, Card, date, PageHeader, StatusBadge } from '@/core/ui';

/** `/app/evidence`: the list. */
export default function EvidencePage() {
  const { t } = useTranslation(['seal', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [items, setItems] = useState<EvidenceItem[] | null>(null);
  const [pictures, setPictures] = useState<Record<string, string>>({});
  const [show, setShow] = useState(true); // a safe picture starts visible and can be hidden for every item at once

  useEffect(() => {
    let live = true;
    const made: string[] = []; // object URLs of this visit; all are released when the screen goes away
    (async () => {
      const list = await caseStore.listEvidence();
      if (!live) return;
      setItems([...list].sort((a, b) => b.sealedAt.localeCompare(a.sealedAt))); // the list first, the pictures after
      // Only a picture the check called safe can ever be shown, so only those are decrypted, all at once.
      const safe = list.filter((e) => e.blobId && e.nsfw === 'safe');
      const blobs = await Promise.all(safe.map((e) => caseStore.getBlob(e.id)));
      if (!live) return;
      const urls: Record<string, string> = {};
      safe.forEach((e, i) => {
        const blob = blobs[i];
        if (!blob) return;
        urls[e.id] = URL.createObjectURL(blob);
        made.push(urls[e.id]);
      });
      setPictures(urls);
    })().catch(() => {
      // locked, or no case yet: the shell takes the person on and there is nothing to show
    });
    return () => {
      live = false;
      made.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const where = (e: EvidenceItem): string => {
    const parts = [e.context.platform ? t(`platform.${e.context.platform}`) : '', e.context.account ?? ''].filter(Boolean);
    return parts.length ? ` · ${parts.join(' · ')}` : '';
  };
  const hasPictures = items?.some((e) => pictures[e.id]) ?? false;

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
      <PageHeader title={t('list.title')} onBack={() => navigate('/app/home')} />
      {items?.length === 0 && (
        <Card className="flex flex-col gap-2">
          <p className="font-display text-xl text-ink">{t('list.empty')}</p>
          <p className="font-ui text-base text-muted">{t('list.emptyBody')}</p>
        </Card>
      )}
      {hasPictures && (
        <Button variant="ghost" className="self-start" onClick={() => setShow(!show)}>
          {show ? t('list.hidePictures') : t('list.showPictures')}
        </Button>
      )}
      {items && items.length > 0 && (
        <ul className="flex flex-col gap-3 md:grid md:grid-cols-2">
          {items.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => navigate(`/app/evidence/${e.id}`)}
                className="flex w-full items-center gap-3 rounded-card bg-surface p-3 text-left shadow-soft hover:bg-primary-soft"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-input border border-line bg-paper text-muted">
                  {show && pictures[e.id] ? (
                    <img src={pictures[e.id]} alt="" aria-hidden="true" draggable={false} className="h-full w-full object-cover" />
                  ) : (
                    <ImageOff aria-hidden size={22} />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap gap-2">
                    <StatusBadge tone="success">{t('core:status.sealed')}</StatusBadge>
                    {e.receipt && (
                      <StatusBadge tone="info" icon={<Check aria-hidden size={12} />}>
                        {t('list.receipt')}
                      </StatusBadge>
                    )}
                  </span>
                  <span className="break-words font-ui text-base font-medium text-ink">
                    {t(`kind.${e.kind}`)}
                    {where(e)}
                  </span>
                  <span className="font-ui text-sm text-muted">{date(e.sealedAt, lang)}</span>
                </span>
                <ChevronRight aria-hidden size={20} className="shrink-0 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <BottomActionBar>
        <Button block onClick={() => navigate('/app/seal')}>{t('list.sealMore')}</Button>
      </BottomActionBar>
    </main>
  );
}
