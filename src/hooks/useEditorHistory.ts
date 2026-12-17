import { useCallback, useState, type SetStateAction } from "react";
import {
  createHistory,
  changeHistory,
  undoHistory,
  redoHistory,
} from "../utils/editorHistory";
export function useEditorHistory<T>(initial: T) {
  const [history, setHistory] = useState(() => createHistory(initial));
  const set = useCallback(
    (value: SetStateAction<T>) =>
      setHistory((previous) =>
        changeHistory(
          previous,
          typeof value === "function"
            ? (value as (previous: T) => T)(previous.present)
            : value,
        ),
      ),
    [],
  );
  const reset = useCallback((value: T) => setHistory(createHistory(value)), []);
  const undo = useCallback(() => setHistory(undoHistory), []);
  const redo = useCallback(() => setHistory(redoHistory), []);
  return {
    value: history.present,
    set,
    reset,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
