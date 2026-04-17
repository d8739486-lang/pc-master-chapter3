import { create } from 'zustand';

export enum MODAL_TYPES {
  LOAD_GAME = 'LOAD_GAME',
  OPTIONS = 'OPTIONS',
  UPDATE_LOGS = 'UPDATE_LOGS',
}

interface IModal {
  id: MODAL_TYPES;
  props?: any;
}

interface IModalState {
  stack: IModal[];
  openModal: (id: MODAL_TYPES, props?: any) => void;
  closeModal: (id?: MODAL_TYPES) => void;
}

/**
 * Global Modal Manager Store.
 * Manages a stack of open modals as per Rule 5.2.
 */
export const useModalStore = create<IModalState>((set) => ({
  stack: [],

  openModal: (id, props) => set((state) => ({ 
    stack: [...state.stack, { id, props }] 
  })),

  closeModal: (id) => set((state) => {
    if (id) {
      return { stack: state.stack.filter(m => m.id !== id) };
    }
    return { stack: state.stack.slice(0, -1) };
  }),
}));
