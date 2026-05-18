import { useState, useCallback } from 'react';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  DragOverlay,
} from '@dnd-kit/core';
import type { DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import type { Task, Project, Filters, FilterDate, ViewMode } from '../types';
import { matchesDateFilter } from '../utils/dateUtils';
import ProjectColumn from './ProjectColumn';
import TaskCard from './TaskCard';
import ViewToggle from './ViewToggle';

interface ProjectBoardProps {
  projects: Project[];
  tasks: Task[];
  filters: Filters;
  dateFilter: FilterDate;
  activeProjectId: string | null;
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  onAddTask: (projectId: string) => void;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onReorderTasks: (projectId: string, orderedIds: string[]) => void;
  onMoveTask: (taskId: string, toProjectId: string, newOrder?: number) => void;
}

export default function ProjectBoard({
  projects,
  tasks,
  filters,
  dateFilter,
  activeProjectId,
  view,
  onViewChange,
  onAddTask,
  onComplete,
  onUncomplete,
  onEdit,
  onDelete,
  onReorderTasks,
  onMoveTask,
}: ProjectBoardProps) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // Which projects to show
  const visibleProjects = activeProjectId
    ? projects.filter(p => p.id === activeProjectId)
    : projects;

  // Tasks per project (all tasks, filtering happens inside ProjectColumn)
  const tasksByProject = useCallback(
    (projectId: string) =>
      tasks
        .filter(t => t.projectId === projectId)
        .filter(t => matchesDateFilter(t.dueDate, dateFilter) || true) // pass all, column filters
        .sort((a, b) => a.order - b.order),
    [tasks, dateFilter]
  );

  function handleDragStart(event: DragStartEvent) {
    const { active } = event;
    const task = tasks.find(t => t.id === active.id);
    if (task) setActiveTask(task);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over || !active) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeTask = tasks.find(t => t.id === activeId);
    if (!activeTask) return;

    // Dropping over a project droppable zone
    if (overId.startsWith('project-')) {
      const toProjectId = overId.replace('project-', '');
      if (activeTask.projectId !== toProjectId) {
        onMoveTask(activeId, toProjectId);
      }
      return;
    }

    // Dropping over another task
    const overTask = tasks.find(t => t.id === overId);
    if (!overTask) return;

    if (activeTask.projectId !== overTask.projectId) {
      onMoveTask(activeId, overTask.projectId, overTask.order - 0.5);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeTaskItem = tasks.find(t => t.id === activeId);
    if (!activeTaskItem) return;

    // Dropped on a project zone
    if (overId.startsWith('project-')) {
      const toProjectId = overId.replace('project-', '');
      if (activeTaskItem.projectId !== toProjectId) {
        onMoveTask(activeId, toProjectId);
      }
      return;
    }

    // Dropped on another task — reorder within same project
    const overTask = tasks.find(t => t.id === overId);
    if (!overTask) return;

    if (activeTaskItem.projectId === overTask.projectId) {
      const projectTasks = tasks
        .filter(t => t.projectId === activeTaskItem.projectId)
        .sort((a, b) => a.order - b.order);
      const oldIndex = projectTasks.findIndex(t => t.id === activeId);
      const newIndex = projectTasks.findIndex(t => t.id === overId);
      if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
        const reordered = arrayMove(projectTasks, oldIndex, newIndex);
        onReorderTasks(activeTaskItem.projectId, reordered.map(t => t.id));
      }
    }
  }

  // Count today tasks for header badge
  const todayCount = tasks.filter(t => {
    if (t.completed) return false;
    if (!t.dueDate) return false;
    const d = new Date(t.dueDate + 'T00:00:00');
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return d.getTime() === today.getTime();
  }).length;

  const headerLabel = (() => {
    if (activeProjectId) {
      return projects.find(p => p.id === activeProjectId)?.name ?? 'Project';
    }
    const labels: Record<string, string> = {
      all: 'All Tasks',
      today: 'Today',
      tomorrow: 'Tomorrow',
      this_week: 'This Week',
      overdue: 'Overdue',
      unscheduled: 'Unscheduled',
    };
    return labels[dateFilter] ?? 'Tasks';
  })();

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Board header */}
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-100">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-gray-800">{headerLabel}</h2>
          {dateFilter === 'today' && todayCount > 0 && !activeProjectId && (
            <span className="bg-blue-100 text-blue-600 text-xs font-semibold px-2 py-0.5 rounded-full">
              {todayCount} task{todayCount !== 1 ? 's' : ''} today
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ViewToggle view={view} onChange={onViewChange} />
          <button
            onClick={() => onAddTask(activeProjectId ?? projects[0]?.id)}
            className="flex items-center gap-1.5 bg-blue-500 text-white text-sm font-medium px-3 py-2 rounded-lg hover:bg-blue-600 transition"
          >
            <span className="text-base leading-none">+</span> New Task
          </button>
        </div>
      </div>

      {/* Board columns */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-5 px-6 py-5 overflow-x-auto flex-1 overflow-y-auto scrollbar-thin">
          {visibleProjects.map(project => (
            <ProjectColumn
              key={project.id}
              project={project}
              tasks={tasksByProject(project.id)}
              projects={projects}
              filters={filters}
              dateFilter={dateFilter}
              onAddTask={() => onAddTask(project.id)}
              onComplete={onComplete}
              onUncomplete={onUncomplete}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}

          {visibleProjects.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-300 gap-2">
              <span className="text-5xl">📂</span>
              <p className="text-sm">No projects yet. Create one in the sidebar!</p>
            </div>
          )}
        </div>

        <DragOverlay dropAnimation={{ duration: 150, easing: 'ease' }}>
          {activeTask && (
            <div className="rotate-1 opacity-90">
              <TaskCard
                task={activeTask}
                project={projects.find(p => p.id === activeTask.projectId)}
                onComplete={() => {}}
                onUncomplete={() => {}}
                onEdit={() => {}}
                onDelete={() => {}}
              />
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
