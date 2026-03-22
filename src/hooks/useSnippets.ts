import { useSupabaseSync } from './useSupabaseSync';

export interface Snippet {
  id: string;
  title: string;
  content: string;
  category?: string;
  createdAt: number;
}

const DEFAULT_SNIPPETS: Snippet[] = [
  {
    id: '1',
    title: 'Ước tính công việc',
    content: 'Chào {{tên}},\n\nTôi ước tính thực hiện task {{tên task}} trong vòng {{số}} giờ.\n\nCảm ơn bạn!',
    category: 'Công việc',
    createdAt: Date.now(),
  },
  {
    id: '2',
    title: 'Xác nhận cuộc họp',
    content: 'Chào {{tên}},\n\nXác nhận cuộc họp vào lúc {{giờ}} ngày {{ngày}} tại {{địa điểm}}.\n\nHẹn gặp bạn!',
    category: 'Lịch hẹn',
    createdAt: Date.now() - 1000,
  }
];

export const useSnippets = () => {
  const [snippets, saveSnippets, isLoaded] = useSupabaseSync<Snippet[]>('snippets', DEFAULT_SNIPPETS);

  const addSnippet = (title: string, content: string, category?: string) => {
    const newSnippet: Snippet = {
      id: crypto.randomUUID(),
      title,
      content,
      category,
      createdAt: Date.now(),
    };
    saveSnippets([newSnippet, ...snippets]);
  };

  const updateSnippet = (id: string, title: string, content: string, category?: string) => {
    saveSnippets(snippets.map(s => s.id === id ? { ...s, title, content, category } : s));
  };

  const deleteSnippet = (id: string) => {
    saveSnippets(snippets.filter(s => s.id !== id));
  };

  return { snippets, addSnippet, updateSnippet, deleteSnippet, isLoaded };
};
