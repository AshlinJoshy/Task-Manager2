import { useState, useEffect } from 'react';
import type { Task, Project, Priority, Category } from '../types';
import { todayISO } from '../utils/dateUtils';

interface TaskModalProps {
  task?: Task | null;
  projects: Project[];
  defaultProjectId?: string;
  onSave: (data: {
    title: string;
    description: string;
    dueDate: string | null;
    category: Category;
    priority: Priority;
    projectId: string;
  }) => void;
  onClose: () => void;
}

const PRIORITY_OPTIONS: { value: Priority; label: string; color: string }[] = [
  { value: 'high', label: 'High', color: '#ef4444' },
  { value: 'medium', label: 'Medium', color: '#f59e0b' },
  { value: 'low', label: 'Low', color: '#10b981' },
];

const CATEGORY_OPTIONS: { value: Category; label: string; desc: string }[] = [
  { value: 'short', label: 'Short Task', desc: '< 1 hour' },
  { value: 'long', label: 'Long Task', desc: '1+ hours' },
];

export default function TaskModal({ task, projects, defaultProjectId, onSave, onClose }: TaskModalProps) {
  const firstProjectId = projects[0]?.id ?? '';
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [dueDate, setDueDate] = useState<string>(task?.dueDate ?? todayISO());
  const [noDate, setNoDate] = useState(task ? task.dueDate === null : false);
  const [category, setCategory] = useState<Category>(task?.category ?? 'short');
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'medium');
  const [projectId, setProjectId] = useState(task?.projectId ?? defaultProjectId ?? firstProjectId);
  const [error, setError] = useState('');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setError('Title is required'); return; }
    if (!projectId) { setError('Select a project'); return; }
    onSave({
      title: title.trim(),
      description: description.trim(),
      dueDate: noDate ? null : dueDate,
      category,
      priority,
      projectId,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-modal w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">{task ? 'Edit Task' : 'New Task'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Title *</label>
            <input
              autoFocus
              value={title}
              onChange={e => { setTitle(e.target.value); setError(''); }}
              placeholder="What needs to be done?"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Add details…"
              rows={2}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition resize-none"
            />
          </div>

          {/* Due Date */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Due Date</label>
            <div className="flex items-center gap-3">
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                disabled={noDate}
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition disabled:opacity-40 disabled:bg-gray-50"
              />
              <label className="flex items-center gap-1.5 text-sm text-gray-500 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={noDate}
                  onChange={e => setNoDate(e.target.checked)}
                  className="w-4 h-4 accent-blue-500"
                />
                Unscheduled
              </label>
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Category</label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORY_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setCategory(opt.value)}
                  className={`flex flex-col items-start px-3 py-2.5 rounded-lg border text-sm transition ${
                    category === opt.value
                      ? 'border-blue-400 bg-blue-50 text-blue-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <span className="font-medium">{opt.label}</span>
                  <span className="text-xs opacity-60">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Priority</label>
            <div className="flex gap-2">
              {PRIORITY_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPriority(opt.value)}
                  style={priority === opt.value ? { borderColor: opt.color, background: opt.color + '15', color: opt.color } : {}}
                  className={`flex-1 px-3 py-2 rounded-lg border text-sm font-medium transition ${
                    priority === opt.value
                      ? 'border-current'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Project */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Project</label>
            <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto scrollbar-thin">
              {projects.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProjectId(p.id)}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-sm transition text-left ${
                    projectId === p.id
                      ? 'border-blue-400 bg-blue-50 text-blue-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: p.color }} />
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 bg-blue-500 text-white font-medium text-sm rounded-lg py-2.5 hover:bg-blue-600 transition"
            >
              {task ? 'Save Changes' : 'Add Task'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 bg-gray-100 text-gray-600 text-sm rounded-lg py-2.5 hover:bg-gray-200 transition"
            >Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
