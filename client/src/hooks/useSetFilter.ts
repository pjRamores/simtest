import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi, type AdminQuestionSet } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';
import { useAdminSetStore } from '@/stores/adminSetStore';

/** Values that are valid selections but are not real set ids. */
const SENTINEL_SET_VALUES = new Set(['', '__unassigned__']);

/**
 * Loads the list of active question sets and exposes a required single-select.
 * The selected set ID is persisted in a shared Zustand store so it carries over
 * between admin pages (Questions, Workflow, Import/Export, Media Library, Passages).
 */
export function useSetFilter() {
  const [searchParams] = useSearchParams();
  const addToast = useToastStore((s) => s.addToast);
  const selectedSetId = useAdminSetStore((s) => s.selectedSetId);
  const setSelectedSetId = useAdminSetStore((s) => s.setSelectedSetId);
  const setDefaultSetId = useAdminSetStore((s) => s.setDefaultSetId);
  const hasUserSelection = useAdminSetStore((s) => s.hasUserSelection);
  const [setOptions, setSetOptions] = useState<AdminQuestionSet[]>([]);
  const [setsLoading, setSetsLoading] = useState(true);

  const loadSetOptions = async () => {
    try {
      const result = await adminApi.getQuestionSets({ page: 1, limit: 200 });
      const sets = result.items.filter((s) => s.isActive !== false).map((s) => ({ ...s, _id: s._id ? String(s._id) : '' }));
      const ids = new Set(sets.map((s) => s._id).filter(Boolean));
      const requestedSetId = (searchParams.get('setId') ?? '').trim();
      setSetOptions(sets);

      if (requestedSetId && ids.has(requestedSetId)) {
        // Explicit deep-link wins.
        setSelectedSetId(requestedSetId);
      } else if (hasUserSelection && !SENTINEL_SET_VALUES.has(selectedSetId) && !ids.has(selectedSetId)) {
        // A previously chosen set was removed/deactivated — fall back.
        setSelectedSetId(sets[0]?._id ?? '');
      } else {
        // No-op once the admin has chosen (incl. All/Unassigned).
        setDefaultSetId(sets[0]?._id ?? '');
      }
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      addToast('error', msg ?? 'Could not load question sets.');
    } finally {
      setSetsLoading(false);
    }
  };

  useEffect(() => {
    void loadSetOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return { setOptions, selectedSetId, setSelectedSetId, setsLoading, loadSetOptions };
}
