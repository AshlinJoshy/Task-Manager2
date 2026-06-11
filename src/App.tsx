import { useState, useCallback } from 'react';
import type { Task, FilterDate, ViewMode } from './types';
import { useTaskManager } from './hooks/useTaskManager';
import { useAuth } from './hooks/useAuth';
import Sidebar from './components/Sidebar';
import ProjectBoard from './components/ProjectBoard';
import WeekView from './components/WeekView';
import FilterBar from './components/FilterBar';
import TaskModal from './components/TaskModal';
import AuthScreen from './components/AuthScreen';
import { matchesDateFilter } from './utils/dateUtils';

export default function App() {
  const { session, loading: authLoading, signOut } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-sm text-gray-400">Loading…</div>
      </div>
    );
  }

  if (!session) return <AuthScreen />;

  return (
    <AuthedApp
      userId={session.user.id}
      email={session.user.email ?? ''}
      onSignOut={signOut}
    />
  );
}

interface AuthedAppProps {
  userId: string;
  email: string;
  onSignOut: () => void;
}

function AuthedApp({ userId, email, onSignOut }: AuthedAppProps) {
  const {
    projects,
    tasks,
    filters,
    activeProjectId,
    OTHER_PROJECT_ID,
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
  } = useTaskManager(userId);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [addingToProject, setAddingToProject] = useState<string | undefined>(undefined);
  const [view, setView] = useState<ViewMode>('list');

  const openAddModal = useCallback((projectId: string) => {
    setEditingTask(null);
    setAddingToProject(projectId);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((task: Task) => {
    setEditingTask(task);
    setAddingToProject(undefined);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingTask(null);
    setAddingToProject(undefined);
  }, []);

  const handleSaveTask = useCallback(
    (data: Parameters<typeof addTask>[0]) => {
      if (editingTask) {
        updateTask(editingTask.id, data);
      } else {
        addTask(data);
      }
    },
    [editingTask, addTask, updateTask]
  );

  const handleDeleteTask = useCallback(
    (id: string) => {
      if (window.confirm('Delete this task?')) deleteTask(id);
    },
    [deleteTask]
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-sm text-gray-400">Loading your tasks…</div>
      </div>
    );
  }

  const dateFilter: FilterDate = activeProjectId ? 'all' : filters.date;

  const visibleTasks = tasks.filter(t => {
    const inProject = activeProjectId ? t.projectId === activeProjectId : true;
    if (!inProject) return false;
    if (!matchesDateFilter(t.dueDate, dateFilter)) return false;
    if (filters.status === 'active' && t.completed) return false;
    if (filters.status === 'completed' && !t.completed) return false;
    if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
    if (filters.category !== 'all' && t.category !== filters.category) return false;
    return true;
  });

  const totalForScope = tasks.filter(t => {
    const inProject = activeProjectId ? t.projectId === activeProjectId : true;
    if (!inProject) return false;
    if (!matchesDateFilter(t.dueDate, dateFilter)) return false;
    return true;
  });

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar
        projects={projects}
        tasks={tasks}
        activeProjectId={activeProjectId}
        onSelectProject={setActiveProjectId}
        onAddProject={(name, color) => addProject(name, color)}
        onAddScheduledList={(name, time, days) => addScheduledList(name, time, days)}
        onDeleteProject={deleteProject}
        activeFilter={dateFilter}
        onFilterChange={f => setFilters(prev => ({ ...prev, date: f }))}
        otherProjectId={OTHER_PROJECT_ID}
        email={email}
        onSignOut={onSignOut}
      />

      <main className="flex flex-col flex-1 overflow-hidden">
        {view === 'list' ? (
          <>
            <FilterBar
              filters={filters}
              onFiltersChange={setFilters}
              totalCount={totalForScope.length}
              filteredCount={visibleTasks.length}
            />
            <ProjectBoard
              projects={projects}
              tasks={tasks}
              filters={filters}
              dateFilter={dateFilter}
              activeProjectId={activeProjectId}
              view={view}
              onViewChange={setView}
              onAddTask={openAddModal}
              onComplete={completeTask}
              onUncomplete={uncompleteTask}
              onEdit={openEditModal}
              onDelete={handleDeleteTask}
              onReorderTasks={reorderTasks}
              onMoveTask={moveTask}
            />
          </>
        ) : (
          <WeekView
            tasks={tasks}
            projects={projects}
            filters={filters}
            view={view}
            onViewChange={setView}
            onEdit={openEditModal}
            onComplete={completeTask}
            onUncomplete={uncompleteTask}
            onDelete={handleDeleteTask}
            onUpdateTask={updateTask}
            onAddTask={openAddModal}
          />
        )}
      </main>

      {modalOpen && (
        <TaskModal
          task={editingTask}
          projects={projects}
          defaultProjectId={addingToProject ?? activeProjectId ?? projects[0]?.id}
          onSave={handleSaveTask}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
