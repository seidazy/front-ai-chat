import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export function useAutoScroll(dependency: string) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(true);
  const [showJump, setShowJump] = useState(false);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const node = scrollerRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior });
    setPinned(true);
    setShowJump(false);
  }, []);

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) return;

    const onScroll = () => {
      const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
      const isPinned = distance < 80;
      setPinned(isPinned);
      setShowJump(!isPinned);
    };

    node.addEventListener('scroll', onScroll, { passive: true });
    return () => node.removeEventListener('scroll', onScroll);
  }, []);

  useLayoutEffect(() => {
    if (!pinned) return;
    const node = scrollerRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [dependency, pinned]);

  return { scrollerRef, showJump, scrollToBottom };
}
