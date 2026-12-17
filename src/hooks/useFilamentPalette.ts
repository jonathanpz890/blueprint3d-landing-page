import { useEffect, useState } from 'react';
import { API_BASE } from '../utils/api';

export interface FilamentColor {
  id: string;
  nameEn: string;
  nameHe: string;
  hex: string;
  material: string[];
  stock: boolean;
  active: boolean;
  isDefault?: boolean;
}

export function printableFilaments(items: FilamentColor[]): FilamentColor[] {
  return items
    .filter(f => f.active && f.stock && /^#[\da-f]{6}$/i.test(f.hex))
    .map(f => ({
      ...f,
      hex: f.hex.toLowerCase(),
      material: Array.isArray(f.material) ? f.material : [f.material],
    }))
    .sort((a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)));
}

export function useFilamentPalette() {
  const [colors, setColors] = useState<FilamentColor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]);
    fetch(`${API_BASE}/filaments`, { signal })
      .then(res => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(json => {
        if (json.success === false || !Array.isArray(json.data)) throw new Error();
        if (!controller.signal.aborted) setColors(printableFilaments(json.data));
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setColors([]);
          setError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  const reload = () => {
    setLoading(true);
    setError(false);
    setRevision(v => v + 1);
  };
  useEffect(() => {
    window.addEventListener('focus', reload);
    return () => window.removeEventListener('focus', reload);
  }, []);
  return { colors, loading, error, reload };
}
