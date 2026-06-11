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

export function formatScheduledTime(time: string): string {
  const [hStr, mStr] = time.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  const period = h >= 12 ? 'PM' : 'AM';
  const display = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${display}:${m.toString().padStart(2, '0')} ${period}`;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatRepeatDays(days: number[] | undefined): string {
  if (!days || days.length === 0 || days.length === 7) return 'Daily';
  const sorted = [...days].sort((a, b) => a - b);
  const key = sorted.join(',');
  if (key === '1,2,3,4,5') return 'Weekdays';
  if (key === '0,6') return 'Weekends';
  return sorted.map(d => DAY_LABELS[d]).join(', ');
}

export function repeatMatchesToday(days: number[] | undefined, date: Date): boolean {
  if (!days || days.length === 0) return true;
  return days.includes(date.getDay());
}
