import { useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  DragOverlay,
  useDroppable,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { format, startOfWeek, addDays, addWeeks, subWeeks, isToday } from 'date-fns';
import type { Task, Project, Filters, ViewMode } from '../types';
import TaskCard from './TaskCard';
import ViewToggle from './ViewToggle';

interface WeekViewProps {
  tasks: Task[];
  projects: Project[];
  filters: Filters;
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  onEdit: (task: Task) => void;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onAddTask: (projectId: string) => void;
}

interface DayColumnProps {
  date: Date;
  isCurrentDay: boolean;
  tasks: Task[];
  projects: Project[];
  onEdit: (task: Task) => void;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
  onDelete: (id: string) => void;
}

function WeekDayColumn({
  date,
  isCurrentDay,
  tasks,
  projects,
  onEdit,
  onComplete,
  onUncomplete,
  onDelete,
}: DayColumnProps) {
  const dateStr = format(date, 'yyyy-MM-dd');
  const { setNodeRef, isOver } = useDroppable({
    id: `day-${dateStr}`,
    data: { type: 'day', date: dateStr },
  });

  return (
    <div className="flex flex-col w-56 min-w-56 flex-shrink-0">
      <div className={`text-center mb-2 py-1.5 rounded-lg ${isCurrentDay ? 'bg-blue-50' : ''}`}>
        <p className={`text-xs font-semibold uppercase tracking-wide ${isCurrentDay ? 'text-blue-600' : 'text-gray-400'}`}>
          {format(date, 'EEE')}
        </p>
        <p className={`text-sm ${isCurrentDay ? 'text-blue-700 font-semibold' : 'text-gray-700'}`}>
          {format(date, 'MMM d')}
        </p>
      </div>

      <div
        ref={setNodeRef}
        className={`flex-1 flex flex-col gap-2 p-2 rounded-xl transition-colors min-h-48 ${
          isOver ? 'bg-blue-50 ring-2 ring-blue-200' : 'bg-gray-50'
        }`}
      >
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-300">
            <span className="text-xs">No tasks</span>
          </div>
        ) : (
          tasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              project={projects.find(p => p.id === task.projectId)}
              showProject
              onComplete={onComplete}
              onUncomplete={onUncomplete}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}

interface UnscheduledPanelProps {
  tasks: Task[];
  projects: Project[];
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onEdit: (task: Task) => void;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
  onDelete: (id: string) => void;
}

function UnscheduledPanel({
  tasks,
  projects,
  collapsed,
  onToggleCollapsed,
  onEdit,
  onComplete,
  onUncomplete,
  onDelete,
}: UnscheduledPanelProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'unscheduled-zone',
    data: { type: 'unscheduled' },
  });

  if (collapsed) {
    return (
      <button
        ref={setNodeRef}
        onClick={onToggleCollapsed}
        className={`w-10 border-l border-gray-100 bg-white flex flex-col items-center py-3 gap-2 hover:bg-gray-50 transition-colors ${
          isOver ? 'bg-blue-50' : ''
        }`}
        title="Show unscheduled"
      >
        <span className="text-base">📌</span>
        <span
          className="text-[10px] font-semibold text-gray-500 tracking-widest"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          Unscheduled · {tasks.length}
        </span>
      </button>
    );
  }

  return (
    <div className="w-72 min-w-72 border-l border-gray-100 bg-white flex flex-col">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
            <span>📌</span> Unscheduled
            <span className="text-xs text-gray-400 font-normal">{tasks.length}</span>
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">Drag onto a day to schedule</p>
        </div>
        <button
          onClick={onToggleCollapsed}
          className="w-6 h-6 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100 flex items-center justify-center text-sm flex-shrink-0"
          title="Collapse"
        >›</button>
      </div>
      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin transition-colors ${
          isOver ? 'bg-blue-50 ring-2 ring-blue-200 ring-inset' : ''
        }`}
      >
        {tasks.length === 0 ? (
          <p className="text-xs text-gray-400 italic text-center py-8">No unscheduled tasks</p>
        ) : (
          tasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              project={projects.find(p => p.id === task.projectId)}
              showProject
              onComplete={onComplete}
              onUncomplete={onUncomplete}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default function WeekView({
  tasks,
  projects,
  filters,
  view,
  onViewChange,
  onEdit,
  onComplete,
  onUncomplete,
  onDelete,
  onUpdateTask,
  onAddTask,
}: WeekViewProps) {
  const [currentWeek, setCurrentWeek] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [unscheduledCollapsed, setUnscheduledCollapsed] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(currentWeek, i)),
    [currentWeek]
  );

  const filteredTasks = useMemo(
    () =>
      tasks.filter(t => {
        if (filters.status === 'active' && t.completed) return false;
        if (filters.status === 'completed' && !t.completed) return false;
        if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
        if (filters.category !== 'all' && t.category !== filters.category) return false;
        return true;
      }),
    [tasks, filters]
  );

  const tasksByDate = useMemo(() => {
    const m = new Map<string, Task[]>();
    filteredTasks.forEach(t => {
      if (!t.dueDate) return;
      const arr = m.get(t.dueDate) ?? [];
      arr.push(t);
      m.set(t.dueDate, arr);
    });
    for (const arr of m.values()) arr.sort((a, b) => a.order - b.order);
    return m;
  }, [filteredTasks]);

  const unscheduled = useMemo(
    () => filteredTasks.filter(t => !t.dueDate).sort((a, b) => a.order - b.order),
    [filteredTasks]
  );

  const allTaskIds = useMemo(() => filteredTasks.map(t => t.id), [filteredTasks]);

  function handleDragStart(e: DragStartEvent) {
    const task = tasks.find(t => t.id === e.active.id);
    if (task) setActiveTask(task);
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = e;
    if (!over) return;
    const taskId = active.id as string;
    const overId = over.id as string;

    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    let newDueDate: string | null;
    if (overId.startsWith('day-')) {
      newDueDate = overId.replace('day-', '');
    } else if (overId === 'unscheduled-zone') {
      newDueDate = null;
    } else {
      // Dropped on another task — inherit its date bucket
      const overTask = tasks.find(t => t.id === overId);
      if (!overTask) return;
      newDueDate = overTask.dueDate;
    }

    if (task.dueDate === newDueDate) return;
    onUpdateTask(taskId, { dueDate: newDueDate });
  }

  const weekLabel = `${format(currentWeek, 'MMM d')} – ${format(addDays(currentWeek, 6), 'MMM d, yyyy')}`;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={allTaskIds} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 overflow-hidden">
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-white border-b border-gray-100">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentWeek(subWeeks(currentWeek, 1))}
                  className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-500 flex items-center justify-center text-lg"
                  title="Previous week"
                >‹</button>
                <span className="text-sm font-semibold text-gray-700 min-w-[180px] text-center">
                  {weekLabel}
                </span>
                <button
                  onClick={() => setCurrentWeek(addWeeks(currentWeek, 1))}
                  className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-500 flex items-center justify-center text-lg"
                  title="Next week"
                >›</button>
                <button
                  onClick={() => setCurrentWeek(startOfWeek(new Date(), { weekStartsOn: 1 }))}
                  className="text-xs px-2.5 py-1 rounded-md text-gray-500 hover:bg-gray-100 font-medium"
                >Today</button>
              </div>
              <div className="flex items-center gap-2">
                <ViewToggle view={view} onChange={onViewChange} />
                <button
                  onClick={() => onAddTask(projects[0]?.id)}
                  className="flex items-center gap-1.5 bg-blue-500 text-white text-sm font-medium px-3 py-2 rounded-lg hover:bg-blue-600 transition"
                >
                  <span className="text-base leading-none">+</span> New Task
                </button>
              </div>
            </div>

            {/* Days row — horizontal scroll keeps each column wide enough for cards */}
            <div className="flex gap-3 px-6 py-4 flex-1 overflow-x-auto overflow-y-auto scrollbar-thin">
              {days.map(day => (
                <WeekDayColumn
                  key={day.toISOString()}
                  date={day}
                  isCurrentDay={isToday(day)}
                  tasks={tasksByDate.get(format(day, 'yyyy-MM-dd')) ?? []}
                  projects={projects}
                  onEdit={onEdit}
                  onComplete={onComplete}
                  onUncomplete={onUncomplete}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </div>

          <UnscheduledPanel
            tasks={unscheduled}
            projects={projects}
            collapsed={unscheduledCollapsed}
            onToggleCollapsed={() => setUnscheduledCollapsed(c => !c)}
            onEdit={onEdit}
            onComplete={onComplete}
            onUncomplete={onUncomplete}
            onDelete={onDelete}
          />
        </div>
      </SortableContext>

      <DragOverlay dropAnimation={{ duration: 150, easing: 'ease' }}>
        {activeTask && (
          <div className="rotate-1 opacity-90">
            <TaskCard
              task={activeTask}
              project={projects.find(p => p.id === activeTask.projectId)}
              showProject
              onComplete={() => {}}
              onUncomplete={() => {}}
              onEdit={() => {}}
              onDelete={() => {}}
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
