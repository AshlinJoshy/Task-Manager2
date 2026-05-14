import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Task, Project, Filters } from '../types';
import { matchesDateFilter } from '../utils/dateUtils';
import TaskCard from './TaskCard';

interface ProjectColumnProps {
  project: Project;
  tasks: Task[];
  projects: Project[];
  filters: Filters;
  dateFilter: 'all' | 'today' | 'tomorrow' | 'this_week' | 'overdue' | 'unscheduled';
  onAddTask: () => void;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

export default function ProjectColumn({
  project,
  tasks,
  projects,
  filters,
  dateFilter,
  onAddTask,
  onComplete,
  onUncomplete,
  onEdit,
  onDelete,
}: ProjectColumnProps) {
  const [collapsed, setCollapsed] = useState(false);

  const { setNodeRef, isOver } = useDroppable({
    id: `project-${project.id}`,
    data: { type: 'project', projectId: project.id },
  });

  const filtered = tasks
    .filter(t => {
      if (filters.status === 'active' && t.completed) return false;
      if (filters.status === 'completed' && !t.completed) return false;
      if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
      if (filters.category !== 'all' && t.category !== filters.category) return false;
      if (!matchesDateFilter(t.dueDate, dateFilter)) return false;
      return true;
    })
    .sort((a, b) => {
      // Completed tasks always go to the bottom within the column
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return a.order - b.order;
    });

  const activeCount = tasks.filter(t => !t.completed).length;
  const completedCount = tasks.filter(t => t.completed).length;

  const sortableIds = filtered.map(t => t.id);

  const scheduledTimeDisplay = (() => {
    if (!project.isScheduled || !project.scheduledTime) return null;
    const [hStr, mStr] = project.scheduledTime.split(':');
    const h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    const period = h >= 12 ? 'PM' : 'AM';
    const display = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${display}:${m.toString().padStart(2, '0')} ${period}`;
  })();

  return (
    <div className="flex flex-col min-w-72 w-72 flex-shrink-0">
      {/* Header */}
      <div
        className="flex items-center gap-2 mb-3 cursor-pointer group"
        onClick={() => setCollapsed(c => !c)}
      >
        {project.isScheduled ? (
          <span className="text-base leading-none">🕒</span>
        ) : (
          <div className="w-3 h-3 rounded-sm" style={{ background: project.color }} />
        )}
        <h3 className={`font-semibold text-sm flex-1 ${project.isScheduled ? 'text-purple-700' : 'text-gray-800'}`}>
          {project.name}
          {scheduledTimeDisplay && (
            <span className="ml-1.5 text-[10px] font-normal text-purple-500">
              Daily · {scheduledTimeDisplay}
            </span>
          )}
        </h3>
        {completedCount > 0 && (
          <span className="text-xs text-gray-400">{completedCount} done</span>
        )}
        <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${
          project.isScheduled ? 'text-purple-600 bg-purple-100' : 'text-gray-400 bg-gray-100'
        }`}>
          {activeCount}
        </span>
        <span className="text-xs text-gray-400 group-hover:text-gray-600 transition-colors">
          {collapsed ? '▶' : '▼'}
        </span>
      </div>

      {!collapsed && (
        <>
          <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
            <div
              ref={setNodeRef}
              className={`flex flex-col gap-2 min-h-16 p-2 rounded-xl transition-colors ${
                isOver
                  ? project.isScheduled
                    ? 'bg-purple-50 ring-2 ring-purple-200'
                    : 'bg-blue-50 ring-2 ring-blue-200'
                  : project.isScheduled
                    ? 'bg-purple-50/40'
                    : 'bg-gray-50'
              }`}
            >
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-gray-300">
                  <span className="text-2xl mb-1">📭</span>
                  <p className="text-xs">No tasks</p>
                </div>
              ) : (
                filtered.map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    project={projects.find(p => p.id === task.projectId)}
                    onComplete={onComplete}
                    onUncomplete={onUncomplete}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))
              )}
            </div>
          </SortableContext>

          <button
            onClick={onAddTask}
            className={`mt-2 flex items-center gap-1.5 text-sm px-2 py-1.5 rounded-lg transition-colors group ${
              project.isScheduled
                ? 'text-purple-400 hover:text-purple-600 hover:bg-purple-50'
                : 'text-gray-400 hover:text-blue-500 hover:bg-blue-50'
            }`}
          >
            <span className="text-lg leading-none group-hover:scale-110 transition-transform">+</span>
            Add task
          </button>
        </>
      )}
    </div>
  );
}
