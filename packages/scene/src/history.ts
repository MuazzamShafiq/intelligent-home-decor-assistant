/** Undo/redo stack over immutable states. */
export interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

const LIMIT = 100;

export const createHistory = <T>(present: T): History<T> => ({ past: [], present, future: [] });

// [Undo and redo] A fresh edit saves up to 100 previous states and discards the redo branch.
export function pushHistory<T>(h: History<T>, next: T): History<T> {
  if (next === h.present) return h;
  return { past: [...h.past, h.present].slice(-LIMIT), present: next, future: [] };
}

/** [Undo and redo] Intermediate drag positions can update the preview without filling the history stack. */
export function replacePresent<T>(h: History<T>, next: T): History<T> {
  return { ...h, present: next };
}

// [Undo and redo] Move the current state to the front of future so redo can restore it first.
export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
}

// [Undo and redo] Restore the next state and keep the one being left as the latest undo step.
export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
}
