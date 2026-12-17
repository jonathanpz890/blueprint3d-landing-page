export interface EditorHistory<T> {
  past: T[];
  present: T;
  future: T[];
}
export const createHistory = <T>(present: T): EditorHistory<T> => ({
  past: [],
  present,
  future: [],
});
export function changeHistory<T>(
  history: EditorHistory<T>,
  present: T,
): EditorHistory<T> {
  if (JSON.stringify(history.present) === JSON.stringify(present))
    return history;
  return {
    past: [...history.past, history.present].slice(-100),
    present,
    future: [],
  };
}
export function undoHistory<T>(history: EditorHistory<T>): EditorHistory<T> {
  if (!history.past.length) return history;
  return {
    past: history.past.slice(0, -1),
    present: history.past[history.past.length - 1],
    future: [history.present, ...history.future],
  };
}
export function redoHistory<T>(history: EditorHistory<T>): EditorHistory<T> {
  if (!history.future.length) return history;
  return {
    past: [...history.past, history.present].slice(-100),
    present: history.future[0],
    future: history.future.slice(1),
  };
}
/** Preserve native text undo; numeric fields belong to the 3D editor history. */
export function historyShortcut(
  event: {
    key: string;
    metaKey: boolean;
    ctrlKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
  },
  editingText: boolean,
): "undo" | "redo" | null {
  if (
    editingText ||
    event.altKey ||
    !(event.metaKey || event.ctrlKey) ||
    event.key.toLowerCase() !== "z"
  )
    return null;
  return event.shiftKey ? "redo" : "undo";
}
