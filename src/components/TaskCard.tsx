import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Task, Project } from '../types';
import { formatDueDate, formatCompletedAt, isOverdue } from '../utils/dateUtils';

interface TaskCardProps {
  task: Task;
  project: Project | undefined;
  showProject?: boolean;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

const PRIORITY_CONFIG = {
  high: { label: 'High', bg: 'bg-red-50', text: 'text-red-600', dot: 'bg-red-500', border: 'border-red-200' },
  medium: { label: 'Med', bg: 'bg-amber-50', text: 'text-amber-600', dot: 'bg-amber-500', border: 'border-amber-200' },
  low: { label: 'Low', bg: 'bg-green-50', text: 'text-green-600', dot: 'bg-green-500', border: 'border-green-200' },
};

const CATEGORY_CONFIG = {
  short: { label: 'Short', bg: 'bg-blue-50', text: 'text-blue-600' },
  long: { label: 'Long', bg: 'bg-purple-50', text: 'text-purple-600' },
};

export default function TaskCard({
  task,
  project,
  showProject = false,
  onComplete,
  onUncomplete,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { type: 'task', projectId: task.projectId } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const priority = PRIORITY_CONFIG[task.priority];
  const category = CATEGORY_CONFIG[task.category];
  const overdue = !task.completed && isOverdue(task.dueDate);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group bg-white rounded-xl border transition-shadow ${
        isDragging ? 'shadow-lg' : 'shadow-card hover:shadow-md'
      } ${task.completed ? 'opacity-60' : ''} ${overdue ? 'border-red-200' : 'border-gray-100'}`}
    >
      <div className="p-3.5">
        <div className="flex items-start gap-2">
          {/* Drag handle */}
          <button
            {...attributes}
            {...listeners}
            className="mt-0.5 cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-400 flex-shrink-0 touch-none"
            title="Drag to reorder"
          >
            <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor">
              <circle cx="3" cy="3" r="1.5" /><circle cx="9" cy="3" r="1.5" />
              <circle cx="3" cy="8" r="1.5" /><circle cx="9" cy="8" r="1.5" />
              <circle cx="3" cy="13" r="1.5" /><circle cx="9" cy="13" r="1.5" />
            </svg>
          </button>

          {/* Checkbox */}
          <button
            onClick={() => task.completed ? onUncomplete(task.id) : onComplete(task.id)}
            className={`mt-0.5 w-4 h-4 rounded-full border-2 flex-shrink-0 transition-all ${
              task.completed
                ? 'bg-green-500 border-green-500'
                : 'border-gray-300 hover:border-green-400'
            }`}
          >
            {task.completed && (
              <svg viewBox="0 0 16 16" fill="white" className="w-full h-full p-0.5">
                <path d="M13 4L6 11 3 8" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </button>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium leading-snug ${task.completed ? 'line-through text-gray-400' : 'text-gray-800'}`}>
              {task.title}
            </p>
            {task.description && (
              <p className="text-xs text-gray-400 mt-0.5 line-clamp-2 leading-relaxed">{task.description}</p>
            )}

            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              {/* Priority */}
              <span className={`inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full border ${priority.bg} ${priority.text} ${priority.border}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${priority.dot}`} />
                {priority.label}
              </span>

              {/* Category */}
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${category.bg} ${category.text}`}>
                {category.label}
              </span>

              {/* Due date */}
              {task.dueDate && (
                <span className={`text-xs flex items-center gap-0.5 ${overdue ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                  {overdue ? '⚠️' : '📅'} {formatDueDate(task.dueDate)}
                </span>
              )}
              {!task.dueDate && !task.completed && (
                <span className="text-xs text-gray-300">📌 No date</span>
              )}

              {/* Project indicator */}
              {showProject && project && (
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <span className="w-2 h-2 rounded-full" style={{ background: project.color }} />
                  {project.name}
                </span>
              )}
            </div>

            {/* Completed timestamp */}
            {task.completed && task.completedAt && (
              <p className="text-xs text-green-500 mt-1 flex items-center gap-1">
                <span>✓ Done</span>
                <span className="text-gray-300">·</span>
                <span>{formatCompletedAt(task.completedAt)}</span>
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
            <button
              onClick={() => onEdit(task)}
              className="w-6 h-6 rounded flex items-center justify-center text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors text-xs"
              title="Edit"
            >✏️</button>
            <button
              onClick={() => onDelete(task.id)}
              className="w-6 h-6 rounded flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors text-xs"
              title="Delete"
            >🗑</button>
          </div>
        </div>
      </div>
    </div>
  );
}
