import { useSupabaseSync } from './useSupabaseSync';

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start: string; // ISO string
  end: string;   // ISO string
  category?: string;
  isJST?: boolean;
}

export function useSchedule() {
  const [events, setEvents, isLoaded] = useSupabaseSync<CalendarEvent[]>('snippet_master_events', []);

  const addEvent = (event: Omit<CalendarEvent, 'id'>) => {
    const newEvent = { ...event, id: crypto.randomUUID() };
    setEvents([...events, newEvent]);
  };

  const updateEvent = (id: string, updates: Partial<CalendarEvent>) => {
    setEvents(events.map(e => e.id === id ? { ...e, ...updates } : e));
  };

  const deleteEvent = (id: string) => {
    setEvents(events.filter(e => e.id !== id));
  };

  return { events, addEvent, updateEvent, deleteEvent, isLoaded };
}
