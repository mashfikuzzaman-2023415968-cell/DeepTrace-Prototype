// Layout of one intake step: header, body sliding in (stepSlide), actions pinned at the bottom on phones.
// overflow-x-clip: the 24 px slide-in must never widen the page (a sideways jiggle on phones); clip keeps sticky bars working.
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMotion } from '@/core/theme/motion';
import { BottomActionBar, PageHeader } from '@/core/ui';

/** A screen of the intake flow. `actions` go in the bottom bar; `back` shows the header's back arrow. */
export function Step({ title, subtitle, children, actions, back = true }: {
  title: ReactNode; subtitle?: ReactNode; children?: ReactNode; actions?: ReactNode; back?: boolean;
}) {
  const navigate = useNavigate();
  const { stepSlide } = useMotion();
  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 overflow-x-clip px-4 pb-40 pt-2">
      <PageHeader title={title} subtitle={subtitle} onBack={back ? () => navigate(-1) : undefined} />
      <motion.div variants={stepSlide} initial="hidden" animate="show" className="flex flex-col gap-6">
        {children}
      </motion.div>
      {actions && <BottomActionBar>{actions}</BottomActionBar>}
    </main>
  );
}
