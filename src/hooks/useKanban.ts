import { useSupabaseSync } from './useSupabaseSync';

export type Priority = 'low' | 'medium' | 'high';

export interface KanbanTask {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  columnId: string;
  createdAt: string;
}

export interface KanbanColumn {
  id: string;
  title: string;
}

const DEFAULT_COLUMNS: KanbanColumn[] = [
  { id: 'todo', title: 'Cần làm' },
  { id: 'in-progress', title: 'Đang làm' },
  { id: 'done', title: 'Hoàn thành' }
];

export function useKanban() {
  const [tasks, setTasks, isLoaded] = useSupabaseSync<KanbanTask[]>('snippet_master_kanban_tasks', []);

  // Columns are static for now, but could be synced too
  const columns = DEFAULT_COLUMNS;

  const addTask = (columnId: string, task: Omit<KanbanTask, 'id' | 'columnId' | 'createdAt'>) => {
    const newTask: KanbanTask = {
      ...task,
      id: crypto.randomUUID(),
      columnId,
      createdAt: new Date().toISOString()
    };
    setTasks([...tasks, newTask]);
  };

  const updateTask = (id: string, updates: Partial<KanbanTask>) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const moveTask = (taskId: string, targetColumnId: string) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, columnId: targetColumnId } : t));
  };

  return { tasks, columns, addTask, updateTask, deleteTask, moveTask, isLoaded };
}
