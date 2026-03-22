import { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Copy, 
  Check, 
  Search, 
  Edit3, 
  MessageSquare,
  ChevronRight,
  ChevronLeft,
  X,
  Save,
  Clock,
  Calendar,
  Layout,
  MoreVertical,
  GripVertical,
  ArrowRight,
  Tag,
  Folder,
  Book,
  FileText,
  Hash,
  ChevronDown,
  Zap,
  Trophy,
  Target,
  Flame,
  Award,
  History
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { useSnippets, Snippet } from './hooks/useSnippets';
import { useNotes, Note } from './hooks/useNotes';
import { useGamifiedTimer } from './hooks/useGamifiedTimer';
import { useSchedule, CalendarEvent } from './hooks/useSchedule';
import { useKanban, KanbanTask, Priority } from './hooks/useKanban';
import { calculateDueDate, formatDateTime, getCalendarGrid, isSameDay } from './utils/dateUtils';

export default function App() {
  const { snippets, addSnippet, updateSnippet, deleteSnippet } = useSnippets();
  const { notes, addNote, updateNote, deleteNote } = useNotes();
  const { 
    stats, 
    timeLeft, 
    isActive, 
    startSession, 
    pauseSession, 
    resumeSession, 
    cancelSession, 
    xpToNextLevel,
    currentSessionDuration
  } = useGamifiedTimer();
  const { events, addEvent, updateEvent, deleteEvent } = useSchedule();
  const { tasks, columns, addTask, updateTask, deleteTask, moveTask } = useKanban();

  const [activeTab, setActiveTab] = useState<'snippets' | 'tools' | 'knowledge' | 'schedule' | 'kanban'>('snippets');
  const [activeSubTool, setActiveSubTool] = useState<'calculator' | 'deepwork' | 'taskProgress'>('calculator');
  const [totalTasks, setTotalTasks] = useState<string>('');
  const [completedTasks, setCompletedTasks] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [isEditingTask, setIsEditingTask] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedNoteCategory, setSelectedNoteCategory] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  
  // Calendar state
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Form state for snippets
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState('');

  // Form state for notes
  const [editNoteTitle, setEditNoteTitle] = useState('');
  const [editNoteContent, setEditNoteContent] = useState('');
  const [editNoteCategory, setEditNoteCategory] = useState('');
  const [editNoteTags, setEditNoteTags] = useState('');

  // Form state for events
  const [editEventTitle, setEditEventTitle] = useState('');
  const [editEventDesc, setEditEventDesc] = useState('');
  const [editEventStart, setEditEventStart] = useState('');
  const [editEventEnd, setEditEventEnd] = useState('');

  // Form state for Kanban
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskDesc, setEditTaskDesc] = useState('');
  const [editTaskPriority, setEditTaskPriority] = useState<Priority>('medium');
  const [editTaskColumn, setEditTaskColumn] = useState('todo');
  
  // Values for placeholders, scoped by snippet ID: Record<snippetId, Record<variableName, value>>
  const [placeholderValues, setPlaceholderValues] = useState<Record<string, Record<string, string>>>(() => {
    const saved = localStorage.getItem('placeholderValues_v2');
    return saved ? JSON.parse(saved) : {};
  });
  
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Save placeholder values to localStorage
  useEffect(() => {
    localStorage.setItem('placeholderValues_v2', JSON.stringify(placeholderValues));
  }, [placeholderValues]);

  const filteredSnippets = useMemo(() => {
    return snippets.filter(s => {
      const matchesSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.content.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = !selectedCategory || s.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [snippets, searchQuery, selectedCategory]);

  const categories = useMemo(() => {
    const cats = snippets.map(s => s.category).filter(Boolean) as string[];
    return Array.from(new Set(cats)).sort();
  }, [snippets]);

  const filteredNotes = useMemo(() => {
    return notes.filter(n => {
      const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          n.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = !selectedNoteCategory || n.category === selectedNoteCategory;
      return matchesSearch && matchesCategory;
    });
  }, [notes, searchQuery, selectedNoteCategory]);

  const noteCategories = useMemo(() => {
    const cats = notes.map(n => n.category).filter(Boolean) as string[];
    return Array.from(new Set(cats)).sort();
  }, [notes]);

  const selectedNote = useMemo(() => {
    return notes.find(n => n.id === selectedNoteId) || null;
  }, [notes, selectedNoteId]);

  const selectedSnippet = useMemo(() => {
    return snippets.find(s => s.id === selectedId) || null;
  }, [snippets, selectedId]);

  // Get current values for the selected item
  const currentValues = useMemo(() => {
    return selectedId ? (placeholderValues[selectedId] || {}) : {};
  }, [placeholderValues, selectedId]);

  const updateValue = (key: string, value: string) => {
    if (!selectedId) return;
    setPlaceholderValues(prev => ({
      ...prev,
      [selectedId]: {
        ...(prev[selectedId] || {}),
        [key]: value
      }
    }));
  };

  const clearCurrentValues = () => {
    if (!selectedId) return;
    setPlaceholderValues(prev => {
      const next = { ...prev };
      delete next[selectedId];
      return next;
    });
  };

  // Extract placeholders like {{name}} or xxx
  const placeholders = useMemo(() => {
    if (!selectedSnippet) return [];
    const content = selectedSnippet.content;
    
    // Support both {{name}} and xxx
    const matches = content.match(/\{\{([^}]+)\}\}/g) || [];
    const uniquePlaceholders = Array.from(new Set(matches.map(m => m.slice(2, -2))));
    
    if (content.includes('xxx')) {
      const xxxCount = (content.match(/xxx/g) || []).length;
      for (let i = 1; i <= xxxCount; i++) {
        uniquePlaceholders.push(`Biến ${i} (xxx)`);
      }
    }
    
    return uniquePlaceholders;
  }, [selectedSnippet]);

  // Reset copied state when snippet changes
  useEffect(() => {
    setCopied(false);
  }, [selectedId]);

  const finalMessage = useMemo(() => {
    if (!selectedSnippet) return '';
    let text = selectedSnippet.content;
    
    // Replace {{name}}
    Object.entries(currentValues).forEach(([key, value]) => {
      if (!key.startsWith('Biến')) {
        const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
        text = text.replace(regex, value || `[${key}]`);
      }
    });
    
    // Replace xxx sequentially
    const xxxValues = Object.entries(currentValues)
      .filter(([key]) => key.startsWith('Biến'))
      .map(([, value]) => value);
    
    let xxxIndex = 0;
    text = text.replace(/xxx/g, () => {
      const val = xxxValues[xxxIndex++] || 'xxx';
      return val;
    });
    
    return text;
  }, [selectedSnippet, currentValues]);

  const handleCopy = () => {
    navigator.clipboard.writeText(finalMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const startAdd = () => {
    setEditTitle('');
    setEditContent('');
    setEditCategory('');
    setIsEditing(true);
    setSelectedId(null);
  };

  const startEdit = (snippet: Snippet) => {
    setEditTitle(snippet.title);
    setEditContent(snippet.content);
    setEditCategory(snippet.category || '');
    setIsEditing(true);
  };

  const handleSave = () => {
    if (!editTitle.trim() || !editContent.trim()) return;
    if (selectedId) {
      updateSnippet(selectedId, editTitle, editContent, editCategory.trim() || undefined);
    } else {
      addSnippet(editTitle, editContent, editCategory.trim() || undefined);
    }
    setIsEditing(false);
  };

  const startAddNote = () => {
    setEditNoteTitle('');
    setEditNoteContent('');
    setEditNoteCategory('');
    setEditNoteTags('');
    setIsEditingNote(true);
    setSelectedNoteId(null);
  };

  const startEditNote = (note: Note) => {
    setEditNoteTitle(note.title);
    setEditNoteContent(note.content);
    setEditNoteCategory(note.category || '');
    setEditNoteTags(note.tags.join(', '));
    setIsEditingNote(true);
  };

  const handleSaveNote = () => {
    if (!editNoteTitle.trim() || !editNoteContent.trim()) return;
    const tags = editNoteTags.split(',').map(t => t.trim()).filter(Boolean);
    if (selectedNoteId) {
      updateNote(selectedNoteId, editNoteTitle, editNoteContent, editNoteCategory.trim() || undefined, tags);
    } else {
      addNote(editNoteTitle, editNoteContent, editNoteCategory.trim() || undefined, tags);
    }
    setIsEditingNote(false);
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const startAddEvent = (date: Date) => {
    setSelectedDate(date);
    setEditEventTitle('');
    setEditEventDesc('');
    const startStr = new Date(date);
    startStr.setHours(9, 0, 0, 0);
    const endStr = new Date(date);
    endStr.setHours(10, 0, 0, 0);
    setEditEventStart(startStr.toISOString().slice(0, 16));
    setEditEventEnd(endStr.toISOString().slice(0, 16));
    setSelectedEventId(null);
    setIsEditingEvent(true);
  };

  const startEditEvent = (event: CalendarEvent) => {
    setEditEventTitle(event.title);
    setEditEventDesc(event.description || '');
    setEditEventStart(new Date(event.start).toISOString().slice(0, 16));
    setEditEventEnd(new Date(event.end).toISOString().slice(0, 16));
    setSelectedEventId(event.id);
    setIsEditingEvent(true);
  };

  const handleSaveEvent = () => {
    if (!editEventTitle.trim()) return;
    const eventData = {
      title: editEventTitle,
      description: editEventDesc,
      start: new Date(editEventStart).toISOString(),
      end: new Date(editEventEnd).toISOString(),
    };
    if (selectedEventId) {
      updateEvent(selectedEventId, eventData);
    } else {
      addEvent(eventData);
    }
    setIsEditingEvent(false);
  };

  const startAddTask = (columnId: string) => {
    setEditTaskTitle('');
    setEditTaskDesc('');
    setEditTaskPriority('medium');
    setEditTaskColumn(columnId);
    setSelectedTaskId(null);
    setIsEditingTask(true);
  };

  const startEditTask = (task: KanbanTask) => {
    setEditTaskTitle(task.title);
    setEditTaskDesc(task.description);
    setEditTaskPriority(task.priority);
    setEditTaskColumn(task.columnId);
    setSelectedTaskId(task.id);
    setIsEditingTask(true);
  };

  const handleSaveTask = () => {
    if (!editTaskTitle.trim()) return;
    const taskData = {
      title: editTaskTitle,
      description: editTaskDesc,
      priority: editTaskPriority,
    };
    if (selectedTaskId) {
      updateTask(selectedTaskId, { ...taskData, columnId: editTaskColumn });
    } else {
      addTask(editTaskColumn, taskData);
    }
    setIsEditingTask(false);
  };

  return (
    <div className="h-screen flex flex-col md:flex-row overflow-hidden">
      {/* Column 1: Global Navigation */}
      <div className="w-full md:w-64 border-r border-slate-200 bg-white flex flex-col h-screen flex-shrink-0">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-xl font-bold text-indigo-600 flex items-center gap-2">
              <MessageSquare className="w-6 h-6" />
              Snippet Master
            </h1>
          </div>
          
          <div className="flex flex-col space-y-1">
            <button 
              onClick={() => setActiveTab('snippets')}
              className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all ${
                activeTab === 'snippets' ? 'bg-white shadow-sm text-indigo-600 border border-slate-200/60' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Mẫu tin nhắn
            </button>
            <button 
              onClick={() => setActiveTab('tools')}
              className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all ${
                activeTab === 'tools' ? 'bg-white shadow-sm text-indigo-600 border border-slate-200/60' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Zap className="w-4 h-4" />
              Công cụ
            </button>
            <button 
              onClick={() => setActiveTab('schedule')}
              className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all ${
                activeTab === 'schedule' ? 'bg-white shadow-sm text-indigo-600 border border-slate-200/60' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Calendar className="w-4 h-4" />
              Lịch trình
            </button>
            <button 
              onClick={() => setActiveTab('kanban')}
              className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all ${
                activeTab === 'kanban' ? 'bg-white shadow-sm text-indigo-600 border border-slate-200/60' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Layout className="w-4 h-4" />
              Công việc
            </button>
            <button 
              onClick={() => setActiveTab('knowledge')}
              className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all ${
                activeTab === 'knowledge' ? 'bg-white shadow-sm text-indigo-600 border border-slate-200/60' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Book className="w-4 h-4" />
              Tri thức
            </button>
          </div>
        </div>
      </div>

      {/* Column 2: List / Sub-navigation */}
      <div className="w-full md:w-80 border-r border-slate-200 bg-slate-50/30 flex flex-col h-screen flex-shrink-0">
        <div className="p-4 border-b border-slate-100 bg-white/50 backdrop-blur-sm">
          {activeTab === 'snippets' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="relative flex-1 mr-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text"
                    placeholder="Tìm kiếm mẫu..."
                    className="input-field pl-10 text-sm"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button 
                  onClick={startAdd}
                  className="p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                  title="Thêm snippet mới"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              {/* Category Filter */}
              {categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter transition-all ${
                      !selectedCategory 
                        ? 'bg-indigo-600 text-white shadow-sm' 
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    Tất cả
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat === selectedCategory ? null : cat)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter transition-all ${
                        cat === selectedCategory 
                          ? 'bg-indigo-600 text-white shadow-sm' 
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'knowledge' && (
            <div className="space-y-4 mb-4">
              <div className="flex items-center justify-between">
                <div className="relative flex-1 mr-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text"
                    placeholder="Tìm kiếm tri thức..."
                    className="input-field pl-10 text-sm"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button 
                  onClick={startAddNote}
                  className="p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                  title="Thêm tri thức mới"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              {/* Note Category Filter */}
              {noteCategories.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    onClick={() => setSelectedNoteCategory(null)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter transition-all ${
                      !selectedNoteCategory 
                        ? 'bg-indigo-600 text-white shadow-sm' 
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    Tất cả
                  </button>
                  {noteCategories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedNoteCategory(cat === selectedNoteCategory ? null : cat)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter transition-all ${
                        cat === selectedNoteCategory 
                          ? 'bg-indigo-600 text-white shadow-sm' 
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
          {activeTab === 'snippets' ? (
            <>
              {filteredSnippets.map(snippet => (
                <button
                  key={snippet.id}
                  onClick={() => {
                    setSelectedId(snippet.id);
                    setIsEditing(false);
                  }}
                  className={`w-full text-left p-4 rounded-xl transition-all group relative ${
                    selectedId === snippet.id 
                      ? 'bg-indigo-50 border-indigo-200 shadow-sm' 
                      : 'hover:bg-slate-50 border-transparent'
                  } border`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <h3 className={`font-semibold text-sm truncate pr-2 ${
                        selectedId === snippet.id ? 'text-indigo-900' : 'text-slate-700'
                      }`}>
                        {snippet.title}
                      </h3>
                      {snippet.category && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Tag className="w-2.5 h-2.5 text-slate-400" />
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                            {snippet.category}
                          </span>
                        </div>
                      )}
                    </div>
                    <ChevronRight className={`w-4 h-4 transition-transform flex-shrink-0 ${
                      selectedId === snippet.id ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0'
                    } text-indigo-400`} />
                  </div>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                    {snippet.content}
                  </p>
                </button>
              ))}
              
              {filteredSnippets.length === 0 && (
                <div className="text-center py-10 px-4">
                  <p className="text-slate-400 text-sm italic">Không tìm thấy mẫu nào</p>
                </div>
              )}
            </>
          ) : activeTab === 'knowledge' ? (
            <>
              {filteredNotes.map(note => (
                <button
                  key={note.id}
                  onClick={() => {
                    setSelectedNoteId(note.id);
                    setIsEditingNote(false);
                  }}
                  className={`w-full text-left p-4 rounded-xl transition-all group relative ${
                    selectedNoteId === note.id 
                      ? 'bg-indigo-50 border-indigo-200 shadow-sm' 
                      : 'hover:bg-slate-50 border-transparent'
                  } border`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <h3 className={`font-semibold text-sm truncate pr-2 ${
                        selectedNoteId === note.id ? 'text-indigo-900' : 'text-slate-700'
                      }`}>
                        {note.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        {note.category && (
                          <div className="flex items-center gap-1">
                            <Folder className="w-2.5 h-2.5 text-slate-400" />
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                              {note.category}
                            </span>
                          </div>
                        )}
                        <span className="text-[9px] text-slate-300">•</span>
                        <span className="text-[9px] font-medium text-slate-400">
                          {new Date(note.updatedAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className={`w-4 h-4 transition-transform flex-shrink-0 ${
                      selectedNoteId === note.id ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0'
                    } text-indigo-400`} />
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {note.tags.map(tag => (
                      <span key={tag} className="px-1.5 py-0.5 bg-slate-100 text-[8px] font-bold text-slate-500 rounded uppercase tracking-tighter">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
              
              {filteredNotes.length === 0 && (
                <div className="text-center py-10 px-4">
                  <p className="text-slate-400 text-sm italic">Không tìm thấy tri thức nào</p>
                </div>
              )}
            </>
          ) : activeTab === 'tools' ? (
            <div className="space-y-4">
              <button
                onClick={() => setActiveSubTool('calculator')}
                className={`w-full text-left p-4 rounded-xl transition-all group relative ${
                  activeSubTool === 'calculator' 
                    ? 'bg-indigo-50 border-indigo-200 shadow-sm' 
                    : 'hover:bg-slate-50 border-transparent'
                } border`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${activeSubTool === 'calculator' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className={`font-semibold text-sm ${activeSubTool === 'calculator' ? 'text-indigo-900' : 'text-slate-700'}`}>Tính Due Date</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Theo giờ hành chính</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setActiveSubTool('deepwork')}
                className={`w-full text-left p-4 rounded-xl transition-all group relative ${
                  activeSubTool === 'deepwork' 
                    ? 'bg-indigo-50 border-indigo-200 shadow-sm' 
                    : 'hover:bg-slate-50 border-transparent'
                } border`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${activeSubTool === 'deepwork' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className={`font-semibold text-sm ${activeSubTool === 'deepwork' ? 'text-indigo-900' : 'text-slate-700'}`}>Tập trung</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Gamified Deep Work</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setActiveSubTool('taskProgress')}
                className={`w-full text-left p-4 rounded-xl transition-all group relative ${
                  activeSubTool === 'taskProgress' 
                    ? 'bg-indigo-50 border-indigo-200 shadow-sm' 
                    : 'hover:bg-slate-50 border-transparent'
                } border`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${activeSubTool === 'taskProgress' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                    <Target className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className={`font-semibold text-sm ${activeSubTool === 'taskProgress' ? 'text-indigo-900' : 'text-slate-700'}`}>Tiến độ Task</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Tính % hoàn thành</p>
                  </div>
                </div>
              </button>

              {activeSubTool === 'deepwork' && (
                <div className="mt-6 pt-6 border-t border-slate-100 space-y-6">
                  {/* Stats Card */}
                  <div className="bg-indigo-600 rounded-2xl p-5 text-white shadow-lg shadow-indigo-200">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-indigo-200" />
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">Cấp độ {stats.level}</span>
                      </div>
                      <div className="flex items-center gap-1 bg-indigo-500/50 px-2 py-1 rounded-lg">
                        <Flame className="w-4 h-4 text-orange-300" />
                        <span className="text-xs font-bold">{stats.streak} ngày</span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-bold uppercase tracking-tighter">
                        <span>Kinh nghiệm (XP)</span>
                        <span>{stats.xp} / {xpToNextLevel}</span>
                      </div>
                      <div className="h-2 bg-indigo-900/30 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]"
                          initial={{ width: 0 }}
                          animate={{ width: `${(stats.xp / xpToNextLevel) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* History */}
                  <div>
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <History className="w-3 h-3" />
                      Lịch sử gần đây
                    </h4>
                    <div className="space-y-2">
                      {stats.sessions.slice(0, 5).map(session => (
                        <div key={session.id} className="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                              <Check className="w-3 h-3" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-700">{session.duration} phút tập trung</p>
                              <p className="text-[10px] text-slate-400">{new Date(session.timestamp).toLocaleTimeString('vi-VN')}</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-indigo-600">+{session.xpEarned} XP</span>
                        </div>
                      ))}
                      {stats.sessions.length === 0 && (
                        <p className="text-xs text-slate-400 italic text-center py-4">Chưa có phiên nào</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'schedule' ? (
            <div className="space-y-6">
              {/* Mini Calendar */}
              <div className="bg-white rounded-xl border border-slate-100 p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-700">
                    Tháng {currentDate.getMonth() + 1}, {currentDate.getFullYear()}
                  </h3>
                  <div className="flex gap-1">
                    <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 rounded-lg transition-colors">
                      <ChevronLeft className="w-4 h-4 text-slate-400" />
                    </button>
                    <button onClick={handleNextMonth} className="p-1 hover:bg-slate-100 rounded-lg transition-colors">
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center mb-2">
                  {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(d => (
                    <span key={d} className="text-[10px] font-bold text-slate-400 uppercase">{d}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {getCalendarGrid(currentDate.getFullYear(), currentDate.getMonth()).map((date, i) => (
                    <button
                      key={i}
                      onClick={() => date && setSelectedDate(date)}
                      className={`aspect-square flex items-center justify-center text-[11px] rounded-lg transition-all ${
                        !date ? 'invisible' :
                        isSameDay(date, selectedDate) ? 'bg-indigo-600 text-white font-bold shadow-sm' :
                        isSameDay(date, new Date()) ? 'bg-indigo-50 text-indigo-600 font-bold' :
                        'hover:bg-slate-50 text-slate-600'
                      } relative`}
                    >
                      {date?.getDate()}
                      {date && events.some(e => isSameDay(new Date(e.start), date)) && (
                        <span className={`absolute bottom-1 w-1 h-1 rounded-full ${isSameDay(date, selectedDate) ? 'bg-white' : 'bg-indigo-400'}`} />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Events for Selected Day */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Calendar className="w-3 h-3" />
                    Sự kiện {selectedDate.toLocaleDateString('vi-VN')}
                  </h4>
                  <button 
                    onClick={() => startAddEvent(selectedDate)}
                    className="p-1 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <div className="space-y-2">
                  {events
                    .filter(e => isSameDay(new Date(e.start), selectedDate))
                    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
                    .map(event => (
                      <button
                        key={event.id}
                        onClick={() => startEditEvent(event)}
                        className="w-full text-left p-3 bg-white border border-slate-100 rounded-xl hover:border-indigo-200 transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-1 h-8 bg-indigo-400 rounded-full" />
                          <div>
                            <p className="text-xs font-bold text-slate-700">{event.title}</p>
                            <p className="text-[10px] text-slate-400">
                              {new Date(event.start).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(event.end).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  {events.filter(e => isSameDay(new Date(e.start), selectedDate)).length === 0 && (
                    <p className="text-xs text-slate-400 italic text-center py-4">Không có sự kiện nào</p>
                  )}
                </div>
              </div>
            </div>
          ) : activeTab === 'kanban' ? (
            <div className="space-y-6">
              <div className="bg-indigo-600 rounded-xl p-4 text-white shadow-lg shadow-indigo-100">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-white/20 rounded-lg">
                    <Layout className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">Bảng công việc</h3>
                    <p className="text-[10px] text-indigo-100 uppercase tracking-widest">Kanban Board</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {columns.map(col => (
                    <div key={col.id} className="bg-white/10 rounded-lg p-2 text-center">
                      <p className="text-[10px] font-bold text-indigo-100 uppercase">{col.title}</p>
                      <p className="text-lg font-black">{tasks.filter(t => t.columnId === col.id).length}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Gần đây</h4>
                {tasks.slice(0, 5).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(task => (
                  <button
                    key={task.id}
                    onClick={() => {
                      setActiveTab('kanban');
                      startEditTask(task);
                    }}
                    className="w-full text-left p-3 bg-white border border-slate-100 rounded-xl hover:border-indigo-200 transition-all group"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${
                        task.priority === 'high' ? 'bg-rose-100 text-rose-600' :
                        task.priority === 'medium' ? 'bg-amber-100 text-amber-600' :
                        'bg-emerald-100 text-emerald-600'
                      }`}>
                        {task.priority}
                      </span>
                      <span className="text-[9px] text-slate-400">{new Date(task.createdAt).toLocaleDateString('vi-VN')}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-700 truncate">{task.title}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                onClick={() => setSelectedId('calc-due-date')}
                className={`w-full text-left p-4 rounded-xl transition-all group relative ${
                  selectedId === 'calc-due-date' 
                    ? 'bg-indigo-50 border-indigo-200 shadow-sm' 
                    : 'hover:bg-slate-50 border-transparent'
                } border`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-slate-700">Tính Due Date</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Theo giờ hành chính</p>
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Column 3: Main Content / Detail */}
      <div className="flex-1 bg-slate-50 overflow-y-auto h-screen relative">
        <AnimatePresence mode="wait">
          {isEditing ? (
            // Snippet Editor
            <motion.div 
              key="editor"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-3xl mx-auto p-8"
            >
              <div className="glass rounded-2xl p-8">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold text-slate-800">
                    {selectedId ? 'Chỉnh sửa mẫu' : 'Tạo mẫu mới'}
                  </h2>
                  <button 
                    onClick={() => setIsEditing(false)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X className="w-6 h-6 text-slate-400" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Tiêu đề</label>
                    <input 
                      type="text"
                      className="input-field text-lg"
                      placeholder="Ví dụ: Ước tính task"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Phân loại (Category)</label>
                    <div className="relative">
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="text"
                        className="input-field pl-10"
                        placeholder="Ví dụ: Công việc, Lịch hẹn..."
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        list="category-suggestions"
                      />
                      <datalist id="category-suggestions">
                        {categories.map(cat => <option key={cat} value={cat} />)}
                      </datalist>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Nội dung 
                      <span className="text-xs font-normal text-slate-400 ml-2">
                        (Dùng {'{{biến}}'} hoặc 'xxx' để làm chỗ trống)
                      </span>
                    </label>
                    <textarea 
                      className="input-field min-h-[300px] font-mono text-sm leading-relaxed"
                      placeholder="Chào {{tên}},\nTôi ước tính thực hiện task xxx trong vòng xxx giờ..."
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button onClick={handleSave} className="btn-primary flex-1 justify-center">
                      <Save className="w-5 h-5" />
                      Lưu mẫu
                    </button>
                    <button onClick={() => setIsEditing(false)} className="btn-secondary flex-1 justify-center">
                      Hủy
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : isEditingNote ? (
            // Note Editor
            <motion.div 
              key="note-editor"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto p-8"
            >
              <div className="glass rounded-2xl p-8">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold text-slate-800">
                    {selectedNoteId ? 'Chỉnh sửa tri thức' : 'Thêm tri thức mới'}
                  </h2>
                  <button 
                    onClick={() => setIsEditingNote(false)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X className="w-6 h-6 text-slate-400" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Tiêu đề</label>
                      <input 
                        type="text"
                        className="input-field"
                        placeholder="Tiêu đề bài viết..."
                        value={editNoteTitle}
                        onChange={(e) => setEditNoteTitle(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Phân loại</label>
                      <input 
                        type="text"
                        className="input-field"
                        placeholder="Ví dụ: Kỹ năng, Công cụ..."
                        value={editNoteCategory}
                        onChange={(e) => setEditNoteCategory(e.target.value)}
                        list="note-category-suggestions"
                      />
                      <datalist id="note-category-suggestions">
                        {noteCategories.map(cat => <option key={cat} value={cat} />)}
                      </datalist>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Tags (cách nhau bằng dấu phẩy)</label>
                    <div className="relative">
                      <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="text"
                        className="input-field pl-10"
                        placeholder="tag1, tag2, tag3..."
                        value={editNoteTags}
                        onChange={(e) => setEditNoteTags(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Nội dung (Hỗ trợ Markdown)
                    </label>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <textarea 
                        className="input-field min-h-[400px] font-mono text-sm leading-relaxed"
                        placeholder="# Tiêu đề\n\n- Nội dung 1\n- Nội dung 2..."
                        value={editNoteContent}
                        onChange={(e) => setEditNoteContent(e.target.value)}
                      />
                      <div className="input-field min-h-[400px] bg-slate-50 overflow-y-auto markdown-body">
                        <ReactMarkdown>{editNoteContent || '*Xem trước nội dung tại đây...*'}</ReactMarkdown>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button onClick={handleSaveNote} className="btn-primary flex-1 justify-center">
                      <Save className="w-5 h-5" />
                      Lưu tri thức
                    </button>
                    <button onClick={() => setIsEditingNote(false)} className="btn-secondary flex-1 justify-center">
                      Hủy
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'snippets' && selectedSnippet ? (
            // Snippet View
            <motion.div 
              key="view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl mx-auto p-8"
            >
              <div className="glass rounded-2xl p-8">
                <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-6">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      {selectedSnippet.category && (
                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-bold rounded-full uppercase tracking-tighter">
                          {selectedSnippet.category}
                        </span>
                      )}
                      <span className="text-xs text-slate-400">Mẫu tin nhắn</span>
                    </div>
                    <h2 className="text-3xl font-bold text-slate-800">{selectedSnippet.title}</h2>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => startEdit(selectedSnippet)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      title="Sửa mẫu"
                    >
                      <Edit3 className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => {
                        setConfirmDialog({
                          isOpen: true,
                          title: 'Xóa mẫu tin nhắn',
                          message: 'Bạn có chắc chắn muốn xóa mẫu này?',
                          onConfirm: () => {
                            deleteSnippet(selectedSnippet.id);
                            setSelectedId(null);
                          }
                        });
                      }}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      title="Xóa mẫu"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Biến tùy chỉnh</h3>
                    {placeholders.length > 0 ? (
                      <div className="space-y-4">
                        {placeholders.map(variable => (
                          <div key={variable}>
                            <label className="block text-xs font-medium text-slate-500 mb-1.5 ml-1 uppercase tracking-wide">
                              {variable}
                            </label>
                            <input 
                              type="text"
                              className="input-field"
                              placeholder={`Nhập ${variable}...`}
                              value={currentValues[variable] || ''}
                              onChange={(e) => updateValue(variable, e.target.value)}
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center">
                        <p className="text-xs text-slate-400">Không tìm thấy biến nào trong mẫu này</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Kết quả</h3>
                      <button 
                        onClick={handleCopy}
                        className="btn-secondary py-1.5 px-3 text-xs"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? 'Đã copy' : 'Copy'}
                      </button>
                    </div>
                    <div className="flex-1 bg-slate-900 rounded-xl p-6 text-slate-300 font-mono text-sm leading-relaxed whitespace-pre-wrap border border-slate-800 shadow-inner">
                      {finalMessage}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'knowledge' && selectedNote ? (
            // Note View
            <motion.div 
              key="note-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl mx-auto p-8"
            >
              <div className="glass rounded-2xl p-8">
                <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-6">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      {selectedNote.category && (
                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-bold rounded-full uppercase tracking-tighter">
                          {selectedNote.category}
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        Cập nhật: {new Date(selectedNote.updatedAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    <h2 className="text-3xl font-bold text-slate-800">{selectedNote.title}</h2>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {selectedNote.tags.map(tag => (
                        <span key={tag} className="px-2 py-1 bg-slate-100 text-[10px] font-bold text-slate-500 rounded uppercase tracking-tighter">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => startEditNote(selectedNote)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      title="Sửa tri thức"
                    >
                      <Edit3 className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => {
                        setConfirmDialog({
                          isOpen: true,
                          title: 'Xóa bài viết',
                          message: 'Bạn có chắc chắn muốn xóa bài viết này?',
                          onConfirm: () => {
                            deleteNote(selectedNote.id);
                            setSelectedNoteId(null);
                          }
                        });
                      }}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      title="Xóa tri thức"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="markdown-body p-4 bg-white rounded-xl border border-slate-100 shadow-sm min-h-[400px]">
                  <ReactMarkdown>{selectedNote.content}</ReactMarkdown>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'tools' && activeSubTool === 'calculator' ? (
            <motion.div 
              key="calculator"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-4xl mx-auto p-8"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900">Tính Due Date</h2>
                  <p className="text-slate-500 mt-1">Tính thời gian hoàn thành dựa trên giờ hành chính.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="glass rounded-2xl p-6">
                    <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-6">Thông số đầu vào</h3>
                    <div className="space-y-6">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-2 ml-1 flex items-center gap-2">
                          <Calendar className="w-3 h-3" />
                          Thời gian bắt đầu
                        </label>
                        <input 
                          type="datetime-local"
                          className="input-field"
                          value={currentValues.startTime || new Date().toISOString().slice(0, 16)}
                          onChange={(e) => updateValue('startTime', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-2 ml-1 flex items-center gap-2">
                          <Clock className="w-3 h-3" />
                          Số giờ làm việc (giờ)
                        </label>
                        <input 
                          type="number"
                          step="0.5"
                          min="0"
                          className="input-field"
                          placeholder="Ví dụ: 8"
                          value={currentValues.workingHours || ''}
                          onChange={(e) => updateValue('workingHours', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="mt-8 p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Quy định giờ hành chính</h4>
                      <ul className="text-xs text-slate-600 space-y-1.5">
                        <li className="flex justify-between"><span>Thứ 2 - Thứ 6:</span> <span className="font-medium">Làm việc</span></li>
                        <li className="flex justify-between"><span>Sáng:</span> <span className="font-medium">08:00 - 12:00</span></li>
                        <li className="flex justify-between"><span>Chiều:</span> <span className="font-medium">13:00 - 17:00</span></li>
                        <li className="flex justify-between"><span>Nghỉ:</span> <span className="font-medium">Thứ 7, Chủ Nhật</span></li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-indigo-600 rounded-2xl p-8 shadow-xl text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                      <Clock className="w-32 h-32" />
                    </div>
                    
                    <h3 className="text-sm font-mono text-indigo-200 uppercase tracking-widest mb-8">Kết quả dự kiến</h3>
                    
                    <div className="space-y-8 relative z-10">
                      <div>
                        <p className="text-xs text-indigo-200 mb-1">Bắt đầu</p>
                        <p className="text-lg font-semibold">{formatDateTime(new Date(currentValues.startTime || Date.now()))}</p>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="h-px flex-1 bg-white/20"></div>
                        <div className="px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold uppercase tracking-tighter">
                          +{currentValues.workingHours || 0} giờ làm việc
                        </div>
                        <div className="h-px flex-1 bg-white/20"></div>
                      </div>

                      <div>
                        <p className="text-xs text-indigo-200 mb-1">Hoàn thành (Due Date)</p>
                        <div className="flex items-end justify-between">
                          <p className="text-3xl font-bold">
                            {currentValues.workingHours 
                              ? formatDateTime(calculateDueDate(new Date(currentValues.startTime || Date.now()), parseFloat(currentValues.workingHours)))
                              : '---'}
                          </p>
                          <button 
                            onClick={() => {
                              const result = formatDateTime(calculateDueDate(new Date(currentValues.startTime || Date.now()), parseFloat(currentValues.workingHours || '0')));
                              navigator.clipboard.writeText(result);
                              setCopied(true);
                              setTimeout(() => setCopied(false), 2000);
                            }}
                            className={`p-3 rounded-xl transition-all ${
                              copied ? 'bg-emerald-500 text-white' : 'bg-white text-indigo-600 hover:bg-indigo-50'
                            }`}
                          >
                            {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 glass rounded-2xl">
                    <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <ArrowRight className="w-4 h-4 text-indigo-500" />
                      Sử dụng kết quả
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed mb-4">
                      Kết quả tính toán sẽ tự động bỏ qua các giờ nghỉ trưa (12:00-13:00) và các ngày cuối tuần (Thứ 7, CN).
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {snippets.slice(0, 3).map(s => (
                        <button 
                          key={s.id}
                          onClick={() => {
                            const result = formatDateTime(calculateDueDate(new Date(currentValues.startTime || Date.now()), parseFloat(currentValues.workingHours || '0')));
                            setSelectedId(s.id);
                            setActiveTab('snippets');
                            // We'll need to pass the result to the snippet somehow, 
                            // for now let's just copy it to clipboard and switch
                            navigator.clipboard.writeText(result);
                            alert(`Đã sao chép kết quả: ${result}. Bạn có thể dán vào mẫu tin nhắn.`);
                          }}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-medium rounded-lg transition-colors"
                        >
                          Dùng cho: {s.title}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'tools' && activeSubTool === 'deepwork' ? (
            <motion.div
              key="deepwork"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-2xl mx-auto p-8 h-full flex flex-col items-center justify-center"
            >
              <div className="text-center space-y-8 w-full">
                <div className="relative inline-block">
                  <div className="w-64 h-64 rounded-full border-8 border-slate-200 flex items-center justify-center relative">
                    <svg className="absolute inset-0 -rotate-90 w-full h-full">
                      <circle
                        cx="128"
                        cy="128"
                        r="120"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-indigo-600 transition-all duration-1000"
                        strokeDasharray={754}
                        strokeDashoffset={754 - (754 * (timeLeft / (currentSessionDuration * 60 || 1)))}
                      />
                    </svg>
                    <div className="text-center">
                      <span className="text-6xl font-black text-slate-800 font-mono tracking-tighter">
                        {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                      </span>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mt-2">
                        {isActive ? 'Đang tập trung...' : 'Sẵn sàng?'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-4">
                  {!isActive && timeLeft === 0 ? (
                    <>
                      {[25, 45, 60, 90].map(mins => (
                        <button
                          key={mins}
                          onClick={() => startSession(mins)}
                          className="px-6 py-3 bg-white border border-slate-200 rounded-2xl font-bold text-slate-600 hover:border-indigo-600 hover:text-indigo-600 transition-all shadow-sm"
                        >
                          {mins}m
                        </button>
                      ))}
                    </>
                  ) : (
                    <div className="flex gap-4">
                      {isActive ? (
                        <button
                          onClick={pauseSession}
                          className="px-8 py-4 bg-amber-500 text-white rounded-2xl font-bold shadow-lg shadow-amber-200 hover:scale-105 transition-all"
                        >
                          Tạm dừng
                        </button>
                      ) : (
                        <button
                          onClick={resumeSession}
                          className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:scale-105 transition-all"
                        >
                          Tiếp tục
                        </button>
                      )}
                      <button
                        onClick={cancelSession}
                        className="px-8 py-4 bg-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-300 transition-all"
                      >
                        Hủy bỏ
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 pt-8 border-t border-slate-200">
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Tổng thời gian</p>
                    <p className="text-xl font-bold text-slate-800">{stats.totalFocusMinutes}m</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Cấp độ</p>
                    <p className="text-xl font-bold text-indigo-600">{stats.level}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Chuỗi ngày</p>
                    <p className="text-xl font-bold text-orange-500">{stats.streak}d</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'tools' && activeSubTool === 'taskProgress' ? (
            <motion.div
              key="taskProgress"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-4xl mx-auto p-8"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900">Tiến độ Task</h2>
                  <p className="text-slate-500 mt-1">Tính phần trăm hoàn thành công việc.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="glass rounded-2xl p-6">
                    <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-6">Thông số đầu vào</h3>
                    <div className="space-y-6">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-2 ml-1 flex items-center gap-2">
                          <Layout className="w-3 h-3" />
                          Tổng số task
                        </label>
                        <input 
                          type="number"
                          min="0"
                          className="input-field"
                          placeholder="Ví dụ: 10"
                          value={totalTasks}
                          onChange={(e) => setTotalTasks(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-2 ml-1 flex items-center gap-2">
                          <Check className="w-3 h-3" />
                          Số task đã hoàn thành
                        </label>
                        <input 
                          type="number"
                          min="0"
                          className="input-field"
                          placeholder="Ví dụ: 7"
                          value={completedTasks}
                          onChange={(e) => setCompletedTasks(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-indigo-600 rounded-2xl p-8 shadow-xl text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                      <Target className="w-32 h-32" />
                    </div>
                    
                    <h3 className="text-sm font-mono text-indigo-200 uppercase tracking-widest mb-8">Tiến độ hiện tại</h3>
                    
                    <div className="space-y-8 relative z-10">
                      <div className="text-center">
                        <div className="relative inline-block">
                          <svg className="w-48 h-48 -rotate-90">
                            <circle
                              cx="96"
                              cy="96"
                              r="88"
                              fill="none"
                              stroke="white"
                              strokeOpacity="0.1"
                              strokeWidth="12"
                            />
                            <motion.circle
                              cx="96"
                              cy="96"
                              r="88"
                              fill="none"
                              stroke="white"
                              strokeWidth="12"
                              strokeLinecap="round"
                              initial={{ strokeDasharray: "553 553", strokeDashoffset: 553 }}
                              animate={{ 
                                strokeDashoffset: 553 - (553 * (Math.min(100, (parseFloat(completedTasks) / (parseFloat(totalTasks) || 1)) * 100) / 100)) 
                              }}
                              transition={{ duration: 1, ease: "easeOut" }}
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-4xl font-black">
                              {totalTasks && completedTasks 
                                ? Math.round((parseFloat(completedTasks) / parseFloat(totalTasks)) * 100) 
                                : 0}%
                            </span>
                            <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-widest">Hoàn thành</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                        <div>
                          <p className="text-[10px] text-indigo-200 uppercase tracking-widest mb-1">Đã xong</p>
                          <p className="text-xl font-bold">{completedTasks || 0} / {totalTasks || 0}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-indigo-200 uppercase tracking-widest mb-1">Còn lại</p>
                          <p className="text-xl font-bold">
                            {Math.max(0, (parseFloat(totalTasks) || 0) - (parseFloat(completedTasks) || 0))}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'schedule' ? (
            <div className="h-full flex flex-col p-4 md:p-8 overflow-y-auto">
              {isEditingEvent ? (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="max-w-2xl mx-auto w-full bg-white rounded-2xl shadow-sm border border-slate-100 p-6"
                >
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-slate-800">
                      {selectedEventId ? 'Chỉnh sửa sự kiện' : 'Thêm sự kiện mới'}
                    </h2>
                    <button 
                      onClick={() => setIsEditingEvent(false)}
                      className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                    >
                      <X className="w-5 h-5 text-slate-400" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Tiêu đề</label>
                      <input
                        type="text"
                        value={editEventTitle}
                        onChange={(e) => setEditEventTitle(e.target.value)}
                        placeholder="Tên sự kiện..."
                        className="w-full p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Bắt đầu</label>
                        <input
                          type="datetime-local"
                          value={editEventStart}
                          onChange={(e) => setEditEventStart(e.target.value)}
                          className="w-full p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Kết thúc</label>
                        <input
                          type="datetime-local"
                          value={editEventEnd}
                          onChange={(e) => setEditEventEnd(e.target.value)}
                          className="w-full p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Mô tả</label>
                      <textarea
                        value={editEventDesc}
                        onChange={(e) => setEditEventDesc(e.target.value)}
                        placeholder="Chi tiết sự kiện..."
                        rows={4}
                        className="w-full p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm resize-none"
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <button
                        onClick={handleSaveEvent}
                        className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 flex items-center justify-center gap-2"
                      >
                        <Save className="w-4 h-4" />
                        Lưu sự kiện
                      </button>
                      {selectedEventId && (
                        <button
                          onClick={() => {
                            setConfirmDialog({
                              isOpen: true,
                              title: 'Xóa sự kiện',
                              message: 'Bạn có chắc muốn xóa sự kiện này?',
                              onConfirm: () => {
                                deleteEvent(selectedEventId);
                                setIsEditingEvent(false);
                              }
                            });
                          }}
                          className="p-3 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-all"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center max-w-md mx-auto">
                  <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center mb-6">
                    <Calendar className="w-10 h-10 text-indigo-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-800 mb-2">Lịch trình của bạn</h2>
                  <p className="text-slate-500 mb-8">
                    Chọn một ngày trên lịch hoặc một sự kiện để xem chi tiết và chỉnh sửa.
                  </p>
                  <button
                    onClick={() => startAddEvent(selectedDate)}
                    className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Thêm sự kiện mới
                  </button>
                </div>
              )}
            </div>
          ) : activeTab === 'kanban' ? (
            <div className="h-full flex flex-col p-4 md:p-8 overflow-hidden">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900">Quản lý công việc</h2>
                  <p className="text-slate-500 mt-1">Sắp xếp và theo dõi tiến độ công việc theo dạng Kanban.</p>
                </div>
                <button
                  onClick={() => startAddTask('todo')}
                  className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Thêm công việc
                </button>
              </div>

              <div className="flex-1 flex gap-6 overflow-x-auto pb-4 scrollbar-hide">
                {columns.map(column => (
                  <div key={column.id} className="flex-shrink-0 w-80 flex flex-col">
                    <div className="flex items-center justify-between mb-4 px-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">{column.title}</h3>
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[10px] font-bold rounded-full">
                          {tasks.filter(t => t.columnId === column.id).length}
                        </span>
                      </div>
                      <button 
                        onClick={() => startAddTask(column.id)}
                        className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
                      {tasks.filter(t => t.columnId === column.id).map(task => (
                        <motion.div
                          layoutId={task.id}
                          key={task.id}
                          className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all group cursor-pointer"
                          onClick={() => startEditTask(task)}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                              task.priority === 'high' ? 'bg-rose-50 text-rose-600' :
                              task.priority === 'medium' ? 'bg-amber-50 text-amber-600' :
                              'bg-emerald-50 text-emerald-600'
                            }`}>
                              {task.priority}
                            </span>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {columns.map(c => c.id !== column.id && (
                                <button
                                  key={c.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveTask(task.id, c.id);
                                  }}
                                  className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-indigo-600"
                                  title={`Chuyển sang ${c.title}`}
                                >
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              ))}
                            </div>
                          </div>
                          <h4 className="text-sm font-bold text-slate-800 mb-1">{task.title}</h4>
                          <p className="text-xs text-slate-500 line-clamp-2 mb-3">{task.description}</p>
                          <div className="flex items-center justify-between pt-3 border-t border-slate-50">
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                              <Clock className="w-3 h-3" />
                              {new Date(task.createdAt).toLocaleDateString('vi-VN')}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                      {tasks.filter(t => t.columnId === column.id).length === 0 && (
                        <div className="h-32 border-2 border-dashed border-slate-100 rounded-2xl flex items-center justify-center">
                          <p className="text-xs text-slate-300 italic">Chưa có công việc</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Task Edit Modal */}
              <AnimatePresence>
                {isEditingTask && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 20 }}
                      className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
                    >
                      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="text-xl font-bold text-slate-800">
                          {selectedTaskId ? 'Chi tiết công việc' : 'Thêm công việc mới'}
                        </h3>
                        <button onClick={() => setIsEditingTask(false)} className="p-2 hover:bg-slate-100 rounded-full">
                          <X className="w-5 h-5 text-slate-400" />
                        </button>
                      </div>
                      <div className="p-6 space-y-5">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Tiêu đề</label>
                          <input
                            type="text"
                            value={editTaskTitle}
                            onChange={(e) => setEditTaskTitle(e.target.value)}
                            placeholder="Tên công việc..."
                            className="w-full p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Ưu tiên</label>
                            <select
                              value={editTaskPriority}
                              onChange={(e) => setEditTaskPriority(e.target.value as Priority)}
                              className="w-full p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                            >
                              <option value="low">Thấp</option>
                              <option value="medium">Trung bình</option>
                              <option value="high">Cao</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Trạng thái</label>
                            <select
                              value={editTaskColumn}
                              onChange={(e) => setEditTaskColumn(e.target.value)}
                              className="w-full p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                            >
                              {columns.map(c => (
                                <option key={c.id} value={c.id}>{c.title}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Mô tả</label>
                          <textarea
                            value={editTaskDesc}
                            onChange={(e) => setEditTaskDesc(e.target.value)}
                            placeholder="Mô tả chi tiết công việc..."
                            rows={4}
                            className="w-full p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm resize-none"
                          />
                        </div>
                      </div>
                      <div className="p-6 bg-slate-50 flex gap-3">
                        <button
                          onClick={handleSaveTask}
                          className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
                        >
                          <Save className="w-4 h-4" />
                          Lưu công việc
                        </button>
                        {selectedTaskId && (
                          <button
                            onClick={() => {
                              setConfirmDialog({
                                isOpen: true,
                                title: 'Xóa công việc',
                                message: 'Xóa công việc này?',
                                onConfirm: () => {
                                  deleteTask(selectedTaskId);
                                  setIsEditingTask(false);
                                }
                              });
                            }}
                            className="p-3 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-all"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          ) : activeTab === 'knowledge' && !selectedNoteId && !isEditingNote ? (
            // Knowledge Empty State
            <motion.div 
              key="knowledge-empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-full flex items-center justify-center p-8"
            >
              <div className="text-center max-w-md">
                <div className="w-20 h-20 bg-indigo-100 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <Book className="w-10 h-10" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Hệ thống Tri thức Cá nhân</h2>
                <p className="text-slate-500 mb-8">
                  Lưu trữ các bài viết, ghi chú, hướng dẫn hoặc bí kíp làm việc của bạn tại đây. Hỗ trợ định dạng Markdown.
                </p>
                <button onClick={startAddNote} className="btn-primary mx-auto">
                  <Plus className="w-5 h-5" />
                  Thêm bài viết đầu tiên
                </button>
              </div>
            </motion.div>
          ) : activeTab === 'snippets' && !selectedId && !isEditing ? (
            // Snippets Empty State
            <motion.div 
              key="snippets-empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-full flex flex-col items-center justify-center text-center p-8"
            >
              <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-500 mb-6">
                <MessageSquare className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800">Chào mừng bạn!</h2>
              <p className="text-slate-500 max-w-md mt-2">
                Chọn một mẫu snippet từ danh sách bên trái hoặc tạo mới để bắt đầu quản lý tin nhắn của bạn.
              </p>
              <button 
                onClick={startAdd}
                className="btn-primary mt-8"
              >
                <Plus className="w-5 h-5" />
                Tạo mẫu đầu tiên
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Confirm Dialog */}
      <AnimatePresence>
        {confirmDialog.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden"
            >
              <div className="p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-2">{confirmDialog.title}</h3>
                <p className="text-slate-600 text-sm">{confirmDialog.message}</p>
              </div>
              <div className="p-4 bg-slate-50 flex justify-end gap-3 border-t border-slate-100">
                <button
                  onClick={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Hủy
                </button>
                <button
                  onClick={() => {
                    confirmDialog.onConfirm();
                    setConfirmDialog({ ...confirmDialog, isOpen: false });
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Xác nhận
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

