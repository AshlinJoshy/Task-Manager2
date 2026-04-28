import { format, isToday, isTomorrow, isThisWeek, isPast, parseISO, startOfDay } from 'date-fns';

export function formatCompletedAt(isoString: string): string {
  const date = parseISO(isoString);
  return format(date, 'MMM d, h:mm aa');
}

export function formatDueDate(dateStr: string): string {
  const date = parseISO(dateStr);
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  return format(date, 'MMM d');
}

export function isOverdue(dateStr: string | null): boolean {
  if (!dateStr) return false;
  const date = startOfDay(parseISO(dateStr));
  const today = startOfDay(new Date());
  return date < today;
}

export function matchesDateFilter(
  dueDate: string | null,
  filter: 'all' | 'today' | 'tomorrow' | 'this_week' | 'overdue' | 'unscheduled'
): boolean {
  if (filter === 'all') return true;
  if (filter === 'unscheduled') return dueDate === null;
  if (!dueDate) return false;
  const date = parseISO(dueDate);
  if (filter === 'today') return isToday(date);
  if (filter === 'tomorrow') return isTomorrow(date);
  if (filter === 'this_week') return isThisWeek(date, { weekStartsOn: 1 });
  if (filter === 'overdue') return isPast(startOfDay(date)) && !isToday(date);
  return true;
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}
