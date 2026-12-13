import { createContext, useContext, useEffect, useState } from 'react';
import { resources, units } from './data/roadmapData';

const key = 'ml-roadmap:v1';
const initial = { done: [] as string[], saved: [] as string[], last: '', dark: false, list: false };

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '{}');
    return {
      done: units.filter(unit => data.done?.includes(unit.path)).map(unit => unit.path),
      saved: resources.filter(item => data.saved?.includes(item.url)).map(item => item.url),
      last: units.find(unit => unit.path === data.last)?.path ?? '',
      dark: data.dark === true,
      list: data.list === true,
    };
  } catch {
    return initial;
  }
}

export function useProgressState() {
  const [state, setState] = useState(load);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = state.dark ? 'dark' : 'light';
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      setTemporary(true);
    }
  }, [state]);

  function toggle(field: 'done' | 'saved', value: string) {
    setState(prev => {
      const items = prev[field];
      return { ...prev, [field]: items.includes(value) ? items.filter(item => item !== value) : [...items, value] };
    });
  }
  return { ...state, setState, toggle, temporary };
}

export const ProgressContext = createContext<ReturnType<typeof useProgressState> | null>(null);
export function useProgress() {
  const progress = useContext(ProgressContext);
  if (!progress) throw new Error('Progress provider missing');
  return progress;
}
