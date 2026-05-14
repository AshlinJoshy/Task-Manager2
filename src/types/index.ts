export type Priority = 'high' | 'medium' | 'low';
export type Category = 'short' | 'long';

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string | null; // ISO date string YYYY-MM-DD, null = unscheduled
  category: Category;
  priority: Priority;
  projectId: string;
  completed: boolean;
  completedAt: string | null; // ISO datetime string
  order: number;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  color: string;
  order: number;
  createdAt: string;
  isScheduled?: boolean;
  scheduledTime?: string | null; // "HH:MM" 24-hour format
  lastResetDate?: string | null; // YYYY-MM-DD of last daily reset
}

export type FilterDate = 'all' | 'today' | 'tomorrow' | 'this_week' | 'overdue' | 'unscheduled';
export type FilterPriority = 'all' | Priority;
export type FilterCategory = 'all' | Category;
export type FilterStatus = 'all' | 'active' | 'completed';

export interface Filters {
  date: FilterDate;
  priority: FilterPriority;
  category: FilterCategory;
  status: FilterStatus;
}
