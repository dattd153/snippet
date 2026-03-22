import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export function useSupabaseSync<T>(key: string, initialValue: T) {
  const [data, setData] = useState<T>(() => {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : initialValue;
  });
  const [isLoaded, setIsLoaded] = useState(false);

  // Load initial data from Supabase
  useEffect(() => {
    const loadData = async () => {
      if (!supabase) {
        setIsLoaded(true);
        return;
      }

      try {
        const { data: row, error } = await supabase
          .from('app_data')
          .select('value')
          .eq('key', key)
          .single();

        if (row && row.value) {
          setData(row.value as T);
          localStorage.setItem(key, JSON.stringify(row.value));
        } else if (error && error.code === 'PGRST116') {
          // Row not found, insert initial data
          const saved = localStorage.getItem(key);
          const valueToSync = saved ? JSON.parse(saved) : initialValue;
          await supabase.from('app_data').upsert({ key, value: valueToSync });
        }
      } catch (err) {
        console.error('Error syncing with Supabase:', err);
      } finally {
        setIsLoaded(true);
      }
    };
    
    loadData();
  }, [key]);

  // Save data to both LocalStorage and Supabase
  const saveData = async (newData: T | ((prev: T) => T)) => {
    setData((prev) => {
      const valueToSave = typeof newData === 'function' ? (newData as (prev: T) => T)(prev) : newData;
      localStorage.setItem(key, JSON.stringify(valueToSave));
      
      if (supabase) {
        supabase.from('app_data').upsert({ key, value: valueToSave }).then(({ error }) => {
          if (error) console.error('Error saving to Supabase:', error);
        });
      }
      return valueToSave;
    });
  };

  return [data, saveData, isLoaded] as const;
}
