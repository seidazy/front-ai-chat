const dayMs = 24 * 60 * 60 * 1000;

function startOfDay(timestamp: number) {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function formatClock(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(timestamp);
}

export type ConversationGroupLabel = 'Today' | 'Yesterday' | 'Previous 7 days' | 'Older';

export interface DatedItem {
  updatedAt: number;
}

export interface DateGroup<T extends DatedItem> {
  label: ConversationGroupLabel;
  items: T[];
}

export function groupByRecency<T extends DatedItem>(
  items: T[],
  now = Date.now(),
): DateGroup<T>[] {
  const today = startOfDay(now);
  const yesterday = today - dayMs;
  const weekAgo = today - 7 * dayMs;

  const buckets: Record<ConversationGroupLabel, T[]> = {
    Today: [],
    Yesterday: [],
    'Previous 7 days': [],
    Older: [],
  };

  for (const item of items) {
    const day = startOfDay(item.updatedAt);
    if (day >= today) buckets.Today.push(item);
    else if (day >= yesterday) buckets.Yesterday.push(item);
    else if (day >= weekAgo) buckets['Previous 7 days'].push(item);
    else buckets.Older.push(item);
  }

  return (Object.entries(buckets) as [ConversationGroupLabel, T[]][])
    .filter(([, groupItems]) => groupItems.length > 0)
    .map(([label, groupItems]) => ({ label, items: groupItems }));
}
