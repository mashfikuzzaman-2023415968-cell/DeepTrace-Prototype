// The child-content stop on the hand-over screen. The under-18 answer lives in memory only (core/state/ui) and is
// never stored; the child path sends nothing. A copy of spread's hook, since modules never import each other.
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUi } from '@/core/state/ui';

/** Leaves for `/app/child` as soon as the under-18 answer is set. */
export function useChildStop(): void {
  const under18 = useUi((s) => s.under18);
  const navigate = useNavigate();
  useEffect(() => {
    if (under18) navigate('/app/child', { replace: true });
  }, [under18, navigate]);
}
