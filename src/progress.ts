import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { resources, units } from './data/roadmapData';
import { trackSources, trackUnits } from './data/inference';
import { lectures } from './data/examples';

const key = 'ml-roadmap:v1';
const initial = {
  done: [] as string[], saved: [] as string[], last: '', dark: false, list: false,
  inference: [] as string[], lastInference: '',
};
const links = [...new Set([...resources, ...lectures, ...trackSources].map(item => item.url))];
const subscribe = () => () => {};

// Keep the first hydrated render identical to the static HTML.
export function useClient() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

function load() {
  if (typeof window === 'undefined') return initial;
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '{}');
    return {
      done: units.filter(unit => data.done?.includes(unit.path)).map(unit => unit.path),
      saved: links.filter(url => data.saved?.includes(url)),
      inference: trackUnits.filter(unit => data.inference?.includes(unit.path)).map(unit => unit.path),
      lastInference: trackUnits.find(unit => unit.path === data.lastInference)?.path ?? '',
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
  const client = useClient();
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key === key) setState(load());
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = state.dark ? 'dark' : 'light';
    try {
      const serialized = JSON.stringify(state);
      if (localStorage.getItem(key) !== serialized) localStorage.setItem(key, serialized);
    } catch {
      setTemporary(true);
    }
  }, [state]);

  function toggle(field: 'done' | 'saved' | 'inference', value: string) {
    setState(prev => {
      const items = prev[field];
      return { ...prev, [field]: items.includes(value) ? items.filter(item => item !== value) : [...items, value] };
    });
  }
  return { ...(client ? state : initial), setState, toggle, temporary };
}

export const ProgressContext = createContext<ReturnType<typeof useProgressState> | null>(null);
export function useProgress() {
  const progress = useContext(ProgressContext);
  if (!progress) throw new Error('Progress provider missing');
  return progress;
}
