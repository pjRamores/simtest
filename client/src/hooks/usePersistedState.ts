import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useAdminFilterStore } from '@/stores/adminFilterStore';

/** Like useState, but remembered in memory across admin navigation, keyed by `key`. */
export function usePersistedState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const stored = useAdminFilterStore((s) => s.values[key]);
  const setStore = useAdminFilterStore((s) => s.set);
  const value = (stored === undefined ? initial : stored) as T;
  const setValue = useCallback<Dispatch<SetStateAction<T>>>(
    (next) => {
      setStore(key, (prev: unknown) => {
        const current = (prev === undefined ? initial : prev) as T;
        return typeof next === 'function' ? (next as (p: T) => T)(current) : next;
      });
    },
    [key, setStore, initial],
  );
  return [value, setValue];
}
