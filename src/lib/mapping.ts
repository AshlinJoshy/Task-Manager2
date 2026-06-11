import type { Task, Project } from '../types';

export interface ProjectRow {
  id: string;
  user_id: string;
  name: string;
  color: string;
  position: number;
  is_scheduled: boolean;
  scheduled_time: string | null;
  repeat_days: number[] | null;
  last_reset_date: string | null;
  created_at: string;
}

export interface TaskRow {
  id: string;
  user_id: string;
  project_id: string;
  title: string;
  description: string;
  due_date: string | null;
  category: 'short' | 'long';
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  completed_at: string | null;
  position: number;
  created_at: string;
}

export function projectFromRow(r: ProjectRow): Project {
  return {
    id: r.id,
    name: r.name,
    color: r.color,
    order: r.position,
    createdAt: r.created_at,
    isScheduled: r.is_scheduled || undefined,
    scheduledTime: r.scheduled_time,
    repeatDays: r.repeat_days ?? undefined,
    lastResetDate: r.last_reset_date,
  };
}

export function projectToRow(p: Partial<Project>, userId: string): Partial<ProjectRow> {
  const row: Partial<ProjectRow> = { user_id: userId };
  if (p.id !== undefined) row.id = p.id;
  if (p.name !== undefined) row.name = p.name;
  if (p.color !== undefined) row.color = p.color;
  if (p.order !== undefined) row.position = p.order;
  if (p.isScheduled !== undefined) row.is_scheduled = !!p.isScheduled;
  if (p.scheduledTime !== undefined) row.scheduled_time = p.scheduledTime;
  if (p.repeatDays !== undefined) row.repeat_days = p.repeatDays ?? null;
  if (p.lastResetDate !== undefined) row.last_reset_date = p.lastResetDate;
  return row;
}

export function taskFromRow(r: TaskRow): Task {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    dueDate: r.due_date,
    category: r.category,
    priority: r.priority,
    projectId: r.project_id,
    completed: r.completed,
    completedAt: r.completed_at,
    order: r.position,
    createdAt: r.created_at,
  };
}

export function taskToRow(t: Partial<Task>, userId: string): Partial<TaskRow> {
  const row: Partial<TaskRow> = { user_id: userId };
  if (t.id !== undefined) row.id = t.id;
  if (t.projectId !== undefined) row.project_id = t.projectId;
  if (t.title !== undefined) row.title = t.title;
  if (t.description !== undefined) row.description = t.description;
  if (t.dueDate !== undefined) row.due_date = t.dueDate;
  if (t.category !== undefined) row.category = t.category;
  if (t.priority !== undefined) row.priority = t.priority;
  if (t.completed !== undefined) row.completed = t.completed;
  if (t.completedAt !== undefined) row.completed_at = t.completedAt;
  if (t.order !== undefined) row.position = t.order;
  return row;
}
