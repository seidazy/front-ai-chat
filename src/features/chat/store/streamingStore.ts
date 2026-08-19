import { create } from 'zustand';

type StreamingPhase = 'idle' | 'thinking' | 'streaming';

interface StreamingState {
  conversationId: string | null;
  assistantMessageId: string | null;
  content: string;
  phase: StreamingPhase;
  start: (input: { conversationId: string; assistantMessageId: string }) => void;
  setPhase: (phase: StreamingPhase) => void;
  append: (delta: string) => void;
  flush: () => void;
  reset: () => void;
}

export const useStreamingStore = create<StreamingState>((set) => ({
  conversationId: null,
  assistantMessageId: null,
  content: '',
  phase: 'idle',
  start: ({ conversationId, assistantMessageId }) =>
    set({
      conversationId,
      assistantMessageId,
      content: '',
      phase: 'thinking',
    }),
  setPhase: (phase) => set({ phase }),
  append: (delta) =>
    set((state) => ({
      content: state.content + delta,
      phase: 'streaming',
    })),
  flush: () => undefined,
  reset: () =>
    set({
      conversationId: null,
      assistantMessageId: null,
      content: '',
      phase: 'idle',
    }),
}));
