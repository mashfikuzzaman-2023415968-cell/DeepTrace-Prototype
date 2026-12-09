// The child-content stop on every spread screen (FR-5.9, proposal 6.8 step 2). The under-18 answer lives in memory
// only (core/state/ui), like the age answer of the intake; it is never stored.
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUi } from '@/core/state/ui';

/** Leaves for `/app/child` as soon as the under-18 answer is set (at intake, or with ChildStopToggle). */
export function useChildStop(): void {
  const under18 = useUi((s) => s.under18);
  const navigate = useNavigate();
  useEffect(() => {
    if (under18) navigate('/app/child', { replace: true });
  }, [under18, navigate]);
}
