import { useState } from 'react';
import type { Project, Task, FilterDate } from '../types';
import { formatScheduledTime, formatRepeatDays } from '../utils/dateUtils';

const PROJECT_COLORS = [
  '#4f6ef7', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1',
];

interface SidebarProps {
  projects: Project[];
  tasks: Task[];
  activeProjectId: string | null;
  onSelectProject: (id: string | null) => void;
  onAddProject: (name: string, color: string) => void;
  onAddScheduledList: (name: string, scheduledTime: string, repeatDays?: number[]) => void;
  onDeleteProject: (id: string) => void;
  activeFilter: FilterDate;
  onFilterChange: (f: FilterDate) => void;
  otherProjectId: string;
  email?: string;
  onSignOut?: () => void;
}

const DATE_FILTERS: { label: string; value: FilterDate; icon: string }[] = [
  { label: 'All Tasks', value: 'all', icon: '📋' },
  { label: 'Today', value: 'today', icon: '☀️' },
  { label: 'Tomorrow', value: 'tomorrow', icon: '📅' },
  { label: 'This Week', value: 'this_week', icon: '📆' },
  { label: 'Overdue', value: 'overdue', icon: '⚠️' },
  { label: 'Unscheduled', value: 'unscheduled', icon: '📌' },
];

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKENDS = [0, 6];

function sameDays(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

export default function Sidebar({
  projects,
  tasks,
  activeProjectId,
  onSelectProject,
  onAddProject,
  onAddScheduledList,
  onDeleteProject,
  activeFilter,
  onFilterChange,
  otherProjectId,
  email,
  onSignOut,
}: SidebarProps) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(PROJECT_COLORS[0]);
  const [addingScheduled, setAddingScheduled] = useState(false);
  const [scheduledName, setScheduledName] = useState('');
  const [scheduledTime, setScheduledTime] = useState('09:00');
  const [scheduledDays, setScheduledDays] = useState<number[]>(ALL_DAYS);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  function toggleDay(day: number) {
    setScheduledDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  }

  const activeTasks = tasks.filter(t => !t.completed);

  const scheduledLists = projects.filter(p => p.isScheduled);
  const regularProjects = projects.filter(p => !p.isScheduled);

  function taskCountForFilter(filter: FilterDate): number {
    return activeTasks.filter(t => {
      if (filter === 'all') return true;
      if (filter === 'unscheduled') return t.dueDate === null;
      if (!t.dueDate) return false;
      const d = new Date(t.dueDate + 'T00:00:00');
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
      const weekEnd = new Date(today); weekEnd.setDate(today.getDate() + 7);
      if (filter === 'today') return d.getTime() === today.getTime();
      if (filter === 'tomorrow') return d.getTime() === tomorrow.getTime();
      if (filter === 'this_week') return d >= today && d < weekEnd;
      if (filter === 'overdue') return d < today;
      return false;
    }).length;
  }

  function taskCountForProject(projectId: string): number {
    return activeTasks.filter(t => t.projectId === projectId).length;
  }

  function handleAdd() {
    const name = newName.trim();
    if (!name) return;
    onAddProject(name, newColor);
    setNewName('');
    setNewColor(PROJECT_COLORS[0]);
    setAdding(false);
  }

  function handleAddScheduled() {
    const name = scheduledName.trim();
    if (!name || scheduledDays.length === 0) return;
    onAddScheduledList(name, scheduledTime, scheduledDays);
    setScheduledName('');
    setScheduledTime('09:00');
    setScheduledDays(ALL_DAYS);
    setAddingScheduled(false);
  }

  return (
    <aside className="w-64 min-w-64 bg-white border-r border-gray-100 flex flex-col h-full">
      <div className="px-5 py-5 border-b border-gray-100">
        <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <span className="text-2xl">✅</span> TaskFlow
        </h1>
      </div>

      {/* Date Filters */}
      <div className="px-3 py-3">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-2 mb-2">Views</p>
        {DATE_FILTERS.map(f => {
          const count = taskCountForFilter(f.value);
          const isActive = !activeProjectId && activeFilter === f.value;
          return (
            <button
              key={f.value}
              onClick={() => { onSelectProject(null); onFilterChange(f.value); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-0.5 ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span>{f.icon}</span>
              <span className="flex-1 text-left">{f.label}</span>
              {count > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                  isActive ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'
                }`}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {/* Scheduled Lists */}
        <div className="px-3 py-2">
          <div className="flex items-center justify-between px-2 mb-2">
            <p className="text-xs font-semibold text-purple-500 uppercase tracking-widest">Scheduled</p>
            <button
              onClick={() => setAddingScheduled(true)}
              className="w-5 h-5 rounded-full bg-purple-100 hover:bg-purple-200 text-purple-600 flex items-center justify-center text-sm leading-none transition-colors"
              title="New scheduled list"
            >+</button>
          </div>

          {addingScheduled && (
            <div className="mb-2 px-2 py-3 bg-purple-50 rounded-lg border border-purple-200">
              <input
                autoFocus
                value={scheduledName}
                onChange={e => setScheduledName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleAddScheduled();
                  if (e.key === 'Escape') setAddingScheduled(false);
                }}
                placeholder="List name…"
                className="w-full text-sm border border-purple-200 rounded px-2 py-1.5 mb-2 outline-none focus:border-purple-400"
              />

              <label className="block text-xs font-medium text-purple-600 mb-1">Repeat on</label>
              <div className="flex gap-1 mb-1.5">
                {(['Daily', 'Weekdays', 'Weekends'] as const).map(preset => {
                  const days =
                    preset === 'Daily' ? ALL_DAYS :
                    preset === 'Weekdays' ? WEEKDAYS : WEEKENDS;
                  const active = sameDays(scheduledDays, days);
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setScheduledDays(days)}
                      className={`flex-1 text-[10px] font-medium rounded px-1 py-1 transition ${
                        active
                          ? 'bg-purple-500 text-white'
                          : 'bg-white text-purple-600 border border-purple-200 hover:bg-purple-100'
                      }`}
                    >{preset}</button>
                  );
                })}
              </div>
              <div className="flex gap-1 mb-2">
                {DAY_LETTERS.map((letter, idx) => {
                  const active = scheduledDays.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`flex-1 text-xs font-semibold rounded py-1 transition ${
                        active
                          ? 'bg-purple-500 text-white'
                          : 'bg-white text-purple-400 border border-purple-200 hover:bg-purple-100'
                      }`}
                    >{letter}</button>
                  );
                })}
              </div>

              <label className="block text-xs font-medium text-purple-600 mb-1">At time</label>
              <input
                type="time"
                value={scheduledTime}
                onChange={e => setScheduledTime(e.target.value)}
                className="w-full text-sm border border-purple-200 rounded px-2 py-1.5 mb-2 outline-none focus:border-purple-400"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddScheduled}
                  disabled={scheduledDays.length === 0}
                  className="flex-1 text-xs bg-purple-500 text-white rounded px-2 py-1 hover:bg-purple-600 disabled:opacity-40 disabled:cursor-not-allowed"
                >Add</button>
                <button
                  onClick={() => setAddingScheduled(false)}
                  className="flex-1 text-xs bg-gray-200 text-gray-600 rounded px-2 py-1 hover:bg-gray-300"
                >Cancel</button>
              </div>
            </div>
          )}

          {scheduledLists.length === 0 && !addingScheduled && (
            <p className="px-3 py-1 text-xs text-gray-400 italic">No scheduled lists yet</p>
          )}

          {scheduledLists.map(project => {
            const count = taskCountForProject(project.id);
            const isActive = activeProjectId === project.id;
            return (
              <div key={project.id} className="group relative">
                <button
                  onClick={() => { onSelectProject(project.id); onFilterChange('all'); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-0.5 ${
                    isActive ? 'bg-purple-100 text-purple-700' : 'text-purple-600 hover:bg-purple-50'
                  }`}
                >
                  <span className="text-base leading-none">🕒</span>
                  <span className="flex-1 text-left truncate">
                    <span className="block truncate">{project.name}</span>
                    {project.scheduledTime && (
                      <span className="block text-[10px] font-normal text-purple-400 leading-tight">
                        {formatRepeatDays(project.repeatDays)} · {formatScheduledTime(project.scheduledTime)}
                      </span>
                    )}
                  </span>
                  {count > 0 && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-purple-200 text-purple-700' : 'bg-purple-100 text-purple-600'
                    }`}>{count}</span>
                  )}
                </button>
                <button
                  onClick={() => setDeleteConfirm(project.id)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 text-xs px-1 transition-opacity"
                  title="Delete scheduled list"
                >✕</button>
              </div>
            );
          })}
        </div>

        {/* Projects */}
        <div className="px-3 py-2">
          <div className="flex items-center justify-between px-2 mb-2">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Projects</p>
            <button
              onClick={() => setAdding(true)}
              className="w-5 h-5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center text-sm leading-none transition-colors"
              title="New project"
            >+</button>
          </div>

          {adding && (
            <div className="mb-2 px-2 py-3 bg-gray-50 rounded-lg border border-gray-200">
              <input
                autoFocus
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleAdd();
                  if (e.key === 'Escape') setAdding(false);
                }}
                placeholder="Project name…"
                className="w-full text-sm border border-gray-200 rounded px-2 py-1.5 mb-2 outline-none focus:border-blue-400"
              />
              <div className="flex gap-1 flex-wrap mb-2">
                {PROJECT_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setNewColor(c)}
                    style={{ background: c }}
                    className={`w-5 h-5 rounded-full transition-transform ${newColor === c ? 'scale-125 ring-2 ring-offset-1 ring-gray-400' : ''}`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAdd}
                  className="flex-1 text-xs bg-blue-500 text-white rounded px-2 py-1 hover:bg-blue-600"
                >Add</button>
                <button
                  onClick={() => setAdding(false)}
                  className="flex-1 text-xs bg-gray-200 text-gray-600 rounded px-2 py-1 hover:bg-gray-300"
                >Cancel</button>
              </div>
            </div>
          )}

          {regularProjects.map(project => {
            const count = taskCountForProject(project.id);
            const isActive = activeProjectId === project.id;
            return (
              <div key={project.id} className="group relative">
                <button
                  onClick={() => { onSelectProject(project.id); onFilterChange('all'); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-0.5 ${
                    isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: project.color }} />
                  <span className="flex-1 text-left truncate">{project.name}</span>
                  {count > 0 && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'
                    }`}>{count}</span>
                  )}
                </button>
                {project.id !== otherProjectId && (
                  <button
                    onClick={() => setDeleteConfirm(project.id)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 text-xs px-1 transition-opacity"
                    title="Delete project"
                  >✕</button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Profile / sign-out */}
      {email && onSignOut && (
        <div className="border-t border-gray-100 px-4 py-3 flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-400 leading-tight">Signed in as</p>
            <p className="text-xs font-medium text-gray-600 truncate" title={email}>{email}</p>
          </div>
          <button
            onClick={onSignOut}
            className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100"
            title="Sign out"
          >Sign out</button>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl p-5 shadow-modal max-w-xs w-full mx-4">
            <h3 className="font-semibold text-gray-800 mb-1">Delete?</h3>
            <p className="text-sm text-gray-500 mb-4">Tasks will be moved to "Other". This cannot be undone.</p>
            <div className="flex gap-2">
              <button
                onClick={() => { onDeleteProject(deleteConfirm); setDeleteConfirm(null); }}
                className="flex-1 bg-red-500 text-white text-sm rounded-lg px-3 py-2 hover:bg-red-600"
              >Delete</button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 bg-gray-100 text-gray-700 text-sm rounded-lg px-3 py-2 hover:bg-gray-200"
              >Cancel</button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
