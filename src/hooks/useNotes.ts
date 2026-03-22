import { useSupabaseSync } from './useSupabaseSync';

export interface Note {
  id: string;
  title: string;
  content: string;
  category?: string;
  tags: string[];
  updatedAt: number;
}

const DEFAULT_NOTES: Note[] = [
  {
    id: '1',
    title: 'Cách viết email chuyên nghiệp',
    content: '# Quy tắc viết email\n\n1. **Tiêu đề rõ ràng**: Luôn có tiêu đề tóm tắt nội dung.\n2. **Lời chào**: Phù hợp với đối tượng.\n3. **Nội dung chính**: Ngắn gọn, súc tích.\n4. **Lời kết**: Cảm ơn và ký tên.',
    category: 'Kỹ năng mềm',
    tags: ['email', 'giao tiếp'],
    updatedAt: Date.now(),
  },
  {
    id: '2',
    title: 'Phím tắt VS Code hữu ích',
    content: '## Danh sách phím tắt\n\n- `Ctrl + P`: Tìm kiếm file nhanh.\n- `Ctrl + Shift + P`: Mở Command Palette.\n- `Alt + Up/Down`: Di chuyển dòng code.\n- `Ctrl + /`: Bật/tắt comment.',
    category: 'Công cụ',
    tags: ['vscode', 'developer'],
    updatedAt: Date.now() - 1000,
  }
];

export const useNotes = () => {
  const [notes, saveNotes, isLoaded] = useSupabaseSync<Note[]>('knowledge_base', DEFAULT_NOTES);

  const addNote = (title: string, content: string, category?: string, tags: string[] = []) => {
    const newNote: Note = {
      id: crypto.randomUUID(),
      title,
      content,
      category,
      tags,
      updatedAt: Date.now(),
    };
    saveNotes([newNote, ...notes]);
  };

  const updateNote = (id: string, title: string, content: string, category?: string, tags: string[] = []) => {
    saveNotes(notes.map(n => n.id === id ? { ...n, title, content, category, tags, updatedAt: Date.now() } : n));
  };

  const deleteNote = (id: string) => {
    saveNotes(notes.filter(n => n.id !== id));
  };

  return { notes, addNote, updateNote, deleteNote, isLoaded };
};
