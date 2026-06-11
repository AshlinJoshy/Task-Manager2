import { useState, useCallback, useEffect } from 'react';
import { format } from 'date-fns';
import type { Task, Project, Priority, Category, Filters } from '../types';
import { supabase } from '../lib/supabase';
import {
  projectFromRow,
  projectToRow,
  taskFromRow,
  taskToRow,
  type ProjectRow,
  type TaskRow,
} from '../lib/mapping';
import { repeatMatchesToday } from '../utils/dateUtils';

export const SCHEDULED_LIST_COLOR = '#8b5cf6';
const OTHER_PROJECT_NAME = 'Other';
const OTHER_PROJECT_COLOR = '#94a3b8';

const DEFAULT_FILTERS: Filters = {
  date: 'all',
  priority: 'all',
  category: 'all',
  status: 'active',
};

function generateId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

async function migrateLocalStorage(
  userId: string
): Promise<{ projects: ProjectRow[]; tasks: TaskRow[] } | null> {
  const projRaw = localStorage.getItem('tm_projects');
  const taskRaw = localStorage.getItem('tm_tasks');
  if (!projRaw && !taskRaw) return null;

  let localProjects: Project[] = [];
  let localTasks: Task[] = [];
  try {
    localProjects = projRaw ? JSON.parse(projRaw) : [];
    localTasks = taskRaw ? JSON.parse(taskRaw) : [];
  } catch {
    return null;
  }
  if (localProjects.length === 0 && localTasks.length === 0) return null;

  // Remap old (non-UUID) ids to UUIDs
  const idMap = new Map<string, string>();
  for (const p of localProjects) idMap.set(p.id, generateId());

  const projRows: ProjectRow[] = localProjects.map(p => ({
    id: idMap.get(p.id)!,
    user_id: userId,
    name: p.name,
    color: p.color,
    position: p.order ?? 0,
    is_scheduled: !!p.isScheduled,
    scheduled_time: p.scheduledTime ?? null,
    repeat_days: p.repeatDays ?? null,
    last_reset_date: p.lastResetDate ?? null,
    created_at: p.createdAt ?? new Date().toISOString(),
  }));

  const taskRows: TaskRow[] = localTasks
    .filter(t => idMap.has(t.projectId))
    .map(t => ({
      id: generateId(),
      user_id: userId,
      project_id: idMap.get(t.projectId)!,
      title: t.title,
      description: t.description ?? '',
      due_date: t.dueDate,
      category: t.category,
      priority: t.priority,
      completed: !!t.completed,
      completed_at: t.completedAt,
      position: t.order ?? 0,
      created_at: t.createdAt ?? new Date().toISOString(),
    }));

  if (projRows.length > 0) {
    const { error } = await supabase.from('projects').insert(projRows);
    if (error) {
      console.error('Project migration failed', error);
      return null;
    }
  }
  if (taskRows.length > 0) {
    const { error } = await supabase.from('tasks').insert(taskRows);
    if (error) {
      console.error('Task migration failed', error);
      return { projects: projRows, tasks: [] };
    }
  }

  localStorage.removeItem('tm_projects');
  localStorage.removeItem('tm_tasks');
  return { projects: projRows, tasks: taskRows };
}

export function useTaskManager(userId: string) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [otherProjectId, setOtherProjectId] = useState<string>('');

  // Load + bootstrap + one-time migration
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    async function load() {
      const [projRes, taskRes] = await Promise.all([
        supabase.from('projects').select('*'),
        supabase.from('tasks').select('*'),
      ]);
      if (cancelled) return;
      if (projRes.error || taskRes.error) {
        console.error('Load failed:', projRes.error ?? taskRes.error);
        setLoading(false);
        return;
      }

      let projRows = ((projRes.data as ProjectRow[] | null) ?? []).slice();
      let taskRows = ((taskRes.data as TaskRow[] | null) ?? []).slice();

      if (projRows.length === 0) {
        const migrated = await migrateLocalStorage(userId);
        if (migrated) {
          projRows = migrated.projects.slice();
          taskRows = migrated.tasks.slice();
        }
      }

      let other = projRows.find(p => p.name === OTHER_PROJECT_NAME);
      if (!other) {
        const row = {
          id: generateId(),
          user_id: userId,
          name: OTHER_PROJECT_NAME,
          color: OTHER_PROJECT_COLOR,
          position: 9999,
          is_scheduled: false,
          scheduled_time: null,
          repeat_days: null,
          last_reset_date: null,
          created_at: new Date().toISOString(),
        };
        const { data, error } = await supabase
          .from('projects')
          .insert(row)
          .select()
          .single();
        if (!error && data) {
          other = data as ProjectRow;
          projRows.push(other);
        }
      }

      if (cancelled) return;
      setProjects(projRows.map(projectFromRow).sort((a, b) => a.order - b.order));
      setTasks(taskRows.map(taskFromRow));
      setOtherProjectId(other?.id ?? '');
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Refetch on window focus
  useEffect(() => {
    if (!userId) return;
    async function refetch() {
      const [p, t] = await Promise.all([
        supabase.from('projects').select('*'),
        supabase.from('tasks').select('*'),
      ]);
      if (p.error || t.error) return;
      setProjects(((p.data as ProjectRow[]) ?? []).map(projectFromRow).sort((a, b) => a.order - b.order));
      setTasks(((t.data as TaskRow[]) ?? []).map(taskFromRow));
    }
    window.addEventListener('focus', refetch);
    return () => window.removeEventListener('focus', refetch);
  }, [userId]);

  // Daily reset for scheduled lists
  useEffect(() => {
    if (!userId || !otherProjectId) return;

    async function checkAndReset() {
      const now = new Date();
      const today = format(now, 'yyyy-MM-dd');
      const currentTime = format(now, 'HH:mm');
      const toReset: string[] = [];

      setProjects(prev =>
        prev.map(p => {
          if (!p.isScheduled || !p.scheduledTime) return p;
          if (p.lastResetDate === today) return p;
          if (!repeatMatchesToday(p.repeatDays, now)) return p;
          if (currentTime >= p.scheduledTime) {
            toReset.push(p.id);
            return { ...p, lastResetDate: today };
          }
          return p;
        })
      );

      if (toReset.length === 0) return;

      await supabase.from('projects').update({ last_reset_date: today }).in('id', toReset);

      setTasks(prev =>
        prev.map(t =>
          toReset.includes(t.projectId) && t.completed
            ? { ...t, completed: false, completedAt: null }
            : t
        )
      );
      const { data: rows } = await supabase
        .from('tasks')
        .select('id')
        .in('project_id', toReset)
        .eq('completed', true);
      const ids = ((rows as { id: string }[] | null) ?? []).map(r => r.id);
      if (ids.length > 0) {
        await supabase
          .from('tasks')
          .update({ completed: false, completed_at: null })
          .in('id', ids);
      }
    }

    checkAndReset();
    const interval = setInterval(checkAndReset, 30_000);
    return () => clearInterval(interval);
  }, [userId, otherProjectId]);

  // -- Projects --

  const addProject = useCallback(
    (name: string, color: string) => {
      const newProject: Project = {
        id: generateId(),
        name,
        color,
        order: Date.now(),
        createdAt: new Date().toISOString(),
      };
      setProjects(prev => [...prev, newProject]);
      supabase
        .from('projects')
        .insert(projectToRow(newProject, userId))
        .then(({ error }) => {
          if (error) {
            console.error('addProject failed', error);
            setProjects(prev => prev.filter(p => p.id !== newProject.id));
            alert('Failed to add project: ' + error.message);
          }
        });
      return newProject;
    },
    [userId]
  );

  const addScheduledList = useCallback(
    (name: string, scheduledTime: string, repeatDays?: number[]) => {
      const newProject: Project = {
        id: generateId(),
        name,
        color: SCHEDULED_LIST_COLOR,
        order: Date.now(),
        createdAt: new Date().toISOString(),
        isScheduled: true,
        scheduledTime,
        repeatDays: repeatDays && repeatDays.length > 0 ? repeatDays : undefined,
        lastResetDate: null,
      };
      setProjects(prev => [...prev, newProject]);
      supabase
        .from('projects')
        .insert(projectToRow(newProject, userId))
        .then(({ error }) => {
          if (error) {
            console.error('addScheduledList failed', error);
            setProjects(prev => prev.filter(p => p.id !== newProject.id));
            alert('Failed to add scheduled list: ' + error.message);
          }
        });
      return newProject;
    },
    [userId]
  );

  const deleteProject = useCallback(
    (id: string) => {
      if (!otherProjectId || id === otherProjectId) return;
      const snapshotProjects = projects;
      const snapshotTasks = tasks;

      setTasks(prev =>
        prev.map(t => (t.projectId === id ? { ...t, projectId: otherProjectId } : t))
      );
      setProjects(prev => prev.filter(p => p.id !== id));
      setActiveProjectId(prev => (prev === id ? null : prev));

      (async () => {
        const { error: moveErr } = await supabase
          .from('tasks')
          .update({ project_id: otherProjectId })
          .eq('project_id', id);
        if (moveErr) {
          setProjects(snapshotProjects);
          setTasks(snapshotTasks);
          alert('Failed to delete project: ' + moveErr.message);
          return;
        }
        const { error: delErr } = await supabase.from('projects').delete().eq('id', id);
        if (delErr) {
          console.error('Delete project failed', delErr);
          alert('Failed to delete project: ' + delErr.message);
        }
      })();
    },
    [otherProjectId, projects, tasks]
  );

  // -- Tasks --

  const addTask = useCallback(
    (data: {
      title: string;
      description: string;
      dueDate: string | null;
      category: Category;
      priority: Priority;
      projectId: string;
    }) => {
      const newTask: Task = {
        id: generateId(),
        ...data,
        completed: false,
        completedAt: null,
        order: Date.now(),
        createdAt: new Date().toISOString(),
      };
      setTasks(prev => [...prev, newTask]);
      supabase
        .from('tasks')
        .insert(taskToRow(newTask, userId))
        .then(({ error }) => {
          if (error) {
            console.error('addTask failed', error);
            setTasks(prev => prev.filter(t => t.id !== newTask.id));
            alert('Failed to add task: ' + error.message);
          }
        });
      return newTask;
    },
    [userId]
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
      let prevTask: Task | undefined;
      setTasks(prev =>
        prev.map(t => {
          if (t.id === id) {
            prevTask = t;
            return { ...t, ...updates };
          }
          return t;
        })
      );
      const row = taskToRow(updates, userId);
      delete row.user_id;
      supabase
        .from('tasks')
        .update(row)
        .eq('id', id)
        .then(({ error }) => {
          if (error) {
            console.error('updateTask failed', error);
            if (prevTask) {
              const restored = prevTask;
              setTasks(prev => prev.map(t => (t.id === id ? restored : t)));
            }
            alert('Failed to save: ' + error.message);
          }
        });
    },
    [userId]
  );

  const deleteTask = useCallback((id: string) => {
    let removed: Task | undefined;
    setTasks(prev => {
      removed = prev.find(t => t.id === id);
      return prev.filter(t => t.id !== id);
    });
    supabase
      .from('tasks')
      .delete()
      .eq('id', id)
      .then(({ error }) => {
        if (error && removed) {
          const restore = removed;
          setTasks(prev => [...prev, restore]);
          alert('Failed to delete: ' + error.message);
        }
      });
  }, []);

  const completeTask = useCallback(
    (id: string) => {
      const completedAt = new Date().toISOString();
      updateTask(id, { completed: true, completedAt });
    },
    [updateTask]
  );

  const uncompleteTask = useCallback(
    (id: string) => {
      updateTask(id, { completed: false, completedAt: null });
    },
    [updateTask]
  );

  const reorderTasks = useCallback(
    (projectId: string, orderedIds: string[]) => {
      setTasks(prev =>
        prev.map(t => {
          if (t.projectId !== projectId) return t;
          const idx = orderedIds.indexOf(t.id);
          return idx === -1 ? t : { ...t, order: idx };
        })
      );
      // Persist new positions (best-effort, one row per task)
      orderedIds.forEach((id, idx) => {
        supabase.from('tasks').update({ position: idx }).eq('id', id).then(({ error }) => {
          if (error) console.error('reorder persist failed', error);
        });
      });
    },
    []
  );

  const moveTask = useCallback(
    (taskId: string, toProjectId: string, newOrder?: number) => {
      let prevTask: Task | undefined;
      setTasks(prev =>
        prev.map(t => {
          if (t.id === taskId) {
            prevTask = t;
            return { ...t, projectId: toProjectId, order: newOrder ?? t.order };
          }
          return t;
        })
      );
      const update: Partial<TaskRow> = { project_id: toProjectId };
      if (newOrder !== undefined) update.position = newOrder;
      supabase
        .from('tasks')
        .update(update)
        .eq('id', taskId)
        .then(({ error }) => {
          if (error && prevTask) {
            const restored = prevTask;
            setTasks(prev => prev.map(t => (t.id === taskId ? restored : t)));
            alert('Failed to move task: ' + error.message);
          }
        });
    },
    []
  );

  const sortedProjects = [...projects].sort((a, b) => a.order - b.order);

  return {
    projects: sortedProjects,
    tasks,
    filters,
    activeProjectId,
    OTHER_PROJECT_ID: otherProjectId,
    loading,
    setFilters,
    setActiveProjectId,
    addProject,
    addScheduledList,
    deleteProject,
    addTask,
    updateTask,
    deleteTask,
    completeTask,
    uncompleteTask,
    reorderTasks,
    moveTask,
  };
}
