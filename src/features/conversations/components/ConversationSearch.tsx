import { useUiStore } from '@/features/chat/store/uiStore';
import { Search } from 'lucide-react';
import { useEffect, useRef } from 'react';

export function ConversationSearch() {
  const query = useUiStore((state) => state.searchQuery);
  const setSearchQuery = useUiStore((state) => state.setSearchQuery);
  const token = useUiStore((state) => state.searchFocusToken);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (token > 0) inputRef.current?.focus();
  }, [token]);

  return (
    <label className="relative mx-3 mt-3 block">
      <span className="sr-only">Search conversations</span>
      <Search
        size={15}
        className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-subtle"
      />
      <input
        ref={inputRef}
        value={query}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder="Search"
        className="h-9 w-full rounded-md border border-line bg-canvas pr-3 pl-8 text-sm text-ink placeholder:text-ink-subtle"
      />
    </label>
  );
}
