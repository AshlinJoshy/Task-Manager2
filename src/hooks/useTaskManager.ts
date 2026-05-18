import { useState, useCallback, useEffect } from 'react';
import { format } from 'date-fns';
import type { Task, Project, Priority, Category, Filters } from '../types';
import { repeatMatchesToday } from '../utils/dateUtils';

const OTHER_PROJECT_ID = 'other';
export const SCHEDULED_LIST_COLOR = '#8b5cf6';

const DEFAULT_PROJECTS: Project[] = [
  {
    id: OTHER_PROJECT_ID,
    name: 'Other',
    color: '#94a3b8',
    order: 9999,
    createdAt: new Date().toISOString(),
  },
];

const DEFAULT_FILTERS: Filters = {
  date: 'all',
  priority: 'all',
  category: 'all',
  status: 'active',
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useTaskManager() {
  const [projects, setProjects] = useState<Project[]>(() =>
    load('tm_projects', DEFAULT_PROJECTS)
  );
  const [tasks, setTasks] = useState<Task[]>(() => load('tm_tasks', []));
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  useEffect(() => { save('tm_projects', projects); }, [projects]);
  useEffect(() => { save('tm_tasks', tasks); }, [tasks]);

  // Ensure "Other" project always exists
  useEffect(() => {
    setProjects(prev => {
      if (prev.find(p => p.id === OTHER_PROJECT_ID)) return prev;
      return [...prev, DEFAULT_PROJECTS[0]];
    });
  }, []);

  // Daily reset for scheduled lists: at each list's scheduledTime, uncomplete its tasks
  useEffect(() => {
    function checkAndReset() {
      const now = new Date();
      const today = format(now, 'yyyy-MM-dd');
      const currentTime = format(now, 'HH:mm');
      const listsToReset: string[] = [];

      setProjects(prev =>
        prev.map(p => {
          if (!p.isScheduled || !p.scheduledTime) return p;
          if (p.lastResetDate === today) return p;
          if (!repeatMatchesToday(p.repeatDays, now)) return p;
          if (currentTime >= p.scheduledTime) {
            listsToReset.push(p.id);
            return { ...p, lastResetDate: today };
          }
          return p;
        })
      );

      if (listsToReset.length > 0) {
        setTasks(prev =>
          prev.map(t =>
            listsToReset.includes(t.projectId) && t.completed
              ? { ...t, completed: false, completedAt: null }
              : t
          )
        );
      }
    }

    checkAndReset();
    const interval = setInterval(checkAndReset, 30_000);
    return () => clearInterval(interval);
  }, []);

  const addProject = useCallback((name: string, color: string) => {
    const newProject: Project = {
      id: generateId(),
      name,
      color,
      order: Date.now(),
      createdAt: new Date().toISOString(),
    };
    setProjects(prev => [...prev, newProject]);
    return newProject;
  }, []);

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
      return newProject;
    },
    []
  );

  const updateProject = useCallback((id: string, updates: Partial<Omit<Project, 'id' | 'createdAt'>>) => {
    setProjects(prev => prev.map(p => (p.id === id ? { ...p, ...updates } : p)));
  }, []);

  const deleteProject = useCallback((id: string) => {
    if (id === OTHER_PROJECT_ID) return;
    // Move tasks to "Other"
    setTasks(prev =>
      prev.map(t => (t.projectId === id ? { ...t, projectId: OTHER_PROJECT_ID } : t))
    );
    setProjects(prev => prev.filter(p => p.id !== id));
    setActiveProjectId(prev => (prev === id ? null : prev));
  }, []);

  const reorderProjects = useCallback((orderedIds: string[]) => {
    setProjects(prev =>
      prev.map(p => ({ ...p, order: orderedIds.indexOf(p.id) })).sort((a, b) => a.order - b.order)
    );
  }, []);

  const addTask = useCallback(
    (data: {
      title: string;
      description: string;
      dueDate: string | null;
      category: Category;
      priority: Priority;
      projectId: string;
    }) => {
      const projectId = data.dueDate === null && data.projectId !== OTHER_PROJECT_ID
        ? data.projectId  // keep project even if unscheduled — user chose it
        : data.projectId;
      const newTask: Task = {
        id: generateId(),
        ...data,
        projectId,
        completed: false,
        completedAt: null,
        order: Date.now(),
        createdAt: new Date().toISOString(),
      };
      setTasks(prev => [...prev, newTask]);
      return newTask;
    },
    []
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
      setTasks(prev => prev.map(t => (t.id === id ? { ...t, ...updates } : t)));
    },
    []
  );

  const deleteTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  }, []);

  const completeTask = useCallback((id: string) => {
    setTasks(prev =>
      prev.map(t =>
        t.id === id
          ? { ...t, completed: true, completedAt: new Date().toISOString() }
          : t
      )
    );
  }, []);

  const uncompleteTask = useCallback((id: string) => {
    setTasks(prev =>
      prev.map(t =>
        t.id === id ? { ...t, completed: false, completedAt: null } : t
      )
    );
  }, []);

  const reorderTasks = useCallback((projectId: string, orderedIds: string[]) => {
    setTasks(prev =>
      prev.map(t => {
        if (t.projectId !== projectId) return t;
        const idx = orderedIds.indexOf(t.id);
        return idx === -1 ? t : { ...t, order: idx };
      })
    );
  }, []);

  const moveTask = useCallback((taskId: string, toProjectId: string, newOrder?: number) => {
    setTasks(prev =>
      prev.map(t =>
        t.id === taskId
          ? { ...t, projectId: toProjectId, order: newOrder ?? t.order }
          : t
      )
    );
  }, []);

  const sortedProjects = [...projects].sort((a, b) => a.order - b.order);

  return {
    projects: sortedProjects,
    tasks,
    filters,
    activeProjectId,
    OTHER_PROJECT_ID,
    setFilters,
    setActiveProjectId,
    addProject,
    addScheduledList,
    updateProject,
    deleteProject,
    reorderProjects,
    addTask,
    updateTask,
    deleteTask,
    completeTask,
    uncompleteTask,
    reorderTasks,
    moveTask,
  };
}
