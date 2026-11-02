import { create } from 'zustand';

type Updater = unknown | ((prev: unknown) => unknown);

interface AdminFilterState {
  /** Filter values keyed by "<page>.<field>", kept in memory across navigation. */
  values: Record<string, unknown>;
  set: (key: string, updater: Updater) => void;
}

export const useAdminFilterStore = create<AdminFilterState>((set) => ({
  values: {},
  set: (key, updater) =>
    set((state) => {
      const prev = state.values[key];
      const next = typeof updater === 'function' ? (updater as (p: unknown) => unknown)(prev) : updater;
      return { values: { ...state.values, [key]: next } };
    }),
}));
