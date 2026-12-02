import { useCallback, useEffect, useState } from "react";
import { v4 } from "uuid";
import { embedderSettings } from "../main";

const TITLE_MAX_LENGTH = 60;

function storageKeys() {
  const embedId = embedderSettings?.settings?.embedId;
  return {
    threads: `allm_${embedId}_threads`,
    // Same key used by useSessionId so turning threads off later resumes the
    // last active conversation and turning threads on adopts the existing one.
    legacySession: `allm_${embedId}_session_id`,
  };
}

function newThreadRecord(id = v4()) {
  const now = Date.now();
  return { id, title: null, createdAt: now, updatedAt: now };
}

function makeTitle(text = "") {
  const clean = String(text).replace(/\s+/g, " ").trim();
  if (!clean) return null;
  return clean.length > TITLE_MAX_LENGTH
    ? `${clean.slice(0, TITLE_MAX_LENGTH - 1)}…`
    : clean;
}

function loadState() {
  const keys = storageKeys();
  try {
    const stored = JSON.parse(window.localStorage.getItem(keys.threads));
    if (
      stored &&
      Array.isArray(stored.threads) &&
      stored.threads.length > 0 &&
      stored.threads.every((t) => typeof t?.id === "string")
    ) {
      const activeThreadId = stored.threads.some(
        (t) => t.id === stored.activeThreadId
      )
        ? stored.activeThreadId
        : stored.threads[0].id;
      return { threads: stored.threads, activeThreadId };
    }
  } catch {}

  // First boot with threads enabled: adopt the existing single session (if any)
  // so visitors keep their current conversation.
  const legacyId = window.localStorage.getItem(keys.legacySession);
  const thread = newThreadRecord(legacyId || undefined);
  return { threads: [thread], activeThreadId: thread.id };
}

function persistState(state) {
  const keys = storageKeys();
  window.localStorage.setItem(keys.threads, JSON.stringify(state));
  window.localStorage.setItem(keys.legacySession, state.activeThreadId);
}

/**
 * Manages multiple embed chat threads. Each thread is an embed `sessionId`,
 * so the server needs no changes: history, reset and streaming are all
 * already scoped by session.
 * Does nothing until `settings.loaded` is true and `settings.threads` is "on".
 * @param {{loaded: boolean, threads: string, maxThreads: number}} settings
 */
export default function useThreads(settings = {}) {
  const [state, setState] = useState(null);
  const enabled = !!settings?.loaded && settings?.threads === "on";
  const maxThreads = Number(settings?.maxThreads) || 10;

  useEffect(() => {
    if (!enabled || !embedderSettings?.settings?.embedId) return;
    const initial = loadState();
    persistState(initial);
    setState(initial);
  }, [enabled]);

  const update = useCallback((updater) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      if (next !== prev) persistState(next);
      return next;
    });
  }, []);

  const selectThread = useCallback(
    (threadId) =>
      update((prev) =>
        prev.threads.some((t) => t.id === threadId)
          ? { ...prev, activeThreadId: threadId }
          : prev
      ),
    [update]
  );

  const newThread = useCallback(
    () =>
      update((prev) => {
        // Reuse an existing empty thread instead of piling up blank ones.
        const empty = prev.threads.find((t) => !t.title);
        if (empty) return { ...prev, activeThreadId: empty.id };
        if (prev.threads.length >= maxThreads) return prev;
        const thread = newThreadRecord();
        return {
          threads: [thread, ...prev.threads],
          activeThreadId: thread.id,
        };
      }),
    [update, maxThreads]
  );

  const renameThread = useCallback(
    (threadId, title) =>
      update((prev) => ({
        ...prev,
        threads: prev.threads.map((t) =>
          t.id === threadId ? { ...t, title: makeTitle(title) ?? t.title } : t
        ),
      })),
    [update]
  );

  /** Removes a thread locally. Callers clear server history separately. */
  const removeThread = useCallback(
    (threadId) =>
      update((prev) => {
        const threads = prev.threads.filter((t) => t.id !== threadId);
        if (threads.length === 0) {
          const thread = newThreadRecord();
          return { threads: [thread], activeThreadId: thread.id };
        }
        const activeThreadId =
          prev.activeThreadId === threadId
            ? [...threads].sort((a, b) => b.updatedAt - a.updatedAt)[0].id
            : prev.activeThreadId;
        return { threads, activeThreadId };
      }),
    [update]
  );

  /**
   * Called by the chat whenever its history changes.
   * @param {string} threadId
   * @param {string|null} firstUserMessage - first user message in the thread, if any
   * @param {boolean} touched - true when the user changed the history (sent or reset)
   */
  const recordActivity = useCallback(
    (threadId, firstUserMessage, touched) =>
      update((prev) => {
        const thread = prev.threads.find((t) => t.id === threadId);
        if (!thread) return prev;

        let title = thread.title;
        if (!firstUserMessage && touched) title = null; // chat was reset
        if (firstUserMessage && !title) title = makeTitle(firstUserMessage);

        const updatedAt = touched ? Date.now() : thread.updatedAt;
        if (title === thread.title && updatedAt === thread.updatedAt)
          return prev;

        return {
          ...prev,
          threads: prev.threads.map((t) =>
            t.id === threadId ? { ...t, title, updatedAt } : t
          ),
        };
      }),
    [update]
  );

  const threads = state
    ? [...state.threads].sort((a, b) => b.updatedAt - a.updatedAt)
    : [];
  const hasEmptyThread = threads.some((t) => !t.title);

  return {
    enabled,
    ready: !!state,
    threads,
    activeThreadId: state?.activeThreadId ?? null,
    maxThreads,
    canCreateThread: hasEmptyThread || threads.length < maxThreads,
    selectThread,
    newThread,
    renameThread,
    removeThread,
    recordActivity,
  };
}
