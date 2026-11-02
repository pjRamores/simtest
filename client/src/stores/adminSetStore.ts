import { create } from 'zustand';

interface AdminSetState {
  selectedSetId: string;
  /** True once the admin has explicitly picked an option (incl. "All"/"Unassigned"). */
  hasUserSelection: boolean;
  setSelectedSetId: (id: string) => void;
  /** Sets an initial value only while the admin hasn't chosen anything yet. */
  setDefaultSetId: (id: string) => void;
}

export const useAdminSetStore = create<AdminSetState>((set) => ({
  selectedSetId: '',
  hasUserSelection: false,
  setSelectedSetId: (id) => set({ selectedSetId: id, hasUserSelection: true }),
  setDefaultSetId: (id) => set((state) => (state.hasUserSelection ? state : { ...state, selectedSetId: id })),
}));
