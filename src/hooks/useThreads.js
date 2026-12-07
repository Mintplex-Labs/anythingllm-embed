import { useEffect, useState } from "react";
import { v4 } from "uuid";
import { embedderSettings } from "../main";

const TITLE_LENGTH = 80;
const PREVIEW_LENGTH = 120;

function storageKey() {
  return `allm_${embedderSettings?.settings?.embedId}_threads`;
}

function readThreads() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey()));
    if (!Array.isArray(stored)) return [];
    return stored.filter((thread) => typeof thread?.id === "string");
  } catch {
    return [];
  }
}

function writeThreads(threads) {
  try {
    window.localStorage.setItem(storageKey(), JSON.stringify(threads));
  } catch {}
}

function newThread(id = v4()) {
  return {
    id,
    title: null,
    preview: null,
    updatedAt: Date.now(),
    unread: false,
  };
}

/**
 * Flattens a message into a single line of plain text for the thread list.
 * @param {string} content
 * @param {number} length - max characters kept
 * @returns {string|null}
 */
function snippet(content = "", length) {
  const text = String(content ?? "")
    .replace(/<think>[\s\S]*?(<\/think>|$)/g, "")
    .replace(/[#*_`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text ? text.slice(0, length) : null;
}

function patchThread(threads, id, change) {
  const thread = threads.find((thread) => thread.id === id);
  if (!thread) return threads;
  const patch = typeof change === "function" ? change(thread) : change;
  if (Object.entries(patch).every(([key, value]) => thread[key] === value))
    return threads;
  return threads.map((thread) =>
    thread.id === id ? { ...thread, ...patch } : thread
  );
}

/**
 * Lets a visitor keep several chats unless `data-threads` is off. A thread is just
 * an embed session id, so the server needs to know nothing about them: the list
 * of ids, with a title and preview for each, lives in localStorage.
 * @param {object} settings - embed settings
 * @param {string} sessionId - the session currently shown
 * @param {(id: string) => void} switchSession
 */
export default function useThreads(settings, sessionId, switchSession) {
  const enabled =
    !!settings?.loaded && !["off", "false"].includes(String(settings.threads));
  const [threads, setThreads] = useState([]);

  // The session being shown is always a thread, which is also how the chat a
  // visitor had before threads were turned on becomes their first thread.
  useEffect(() => {
    if (!enabled || !sessionId) return;
    setThreads((prev) => {
      const list = prev.length > 0 ? prev : readThreads();
      return list.some((thread) => thread.id === sessionId)
        ? list
        : [newThread(sessionId), ...list];
    });
  }, [enabled, sessionId]);

  useEffect(() => {
    if (enabled && threads.length > 0) writeThreads(threads);
  }, [enabled, threads]);

  const select = (id) => {
    setThreads((prev) => patchThread(prev, id, { unread: false }));
    switchSession(id);
  };

  const create = () => {
    // An unused thread is reused so blank ones do not pile up.
    const blank = threads.find((thread) => !thread.title);
    if (!blank) return switchSession(v4());
    setThreads((prev) =>
      patchThread(prev, blank.id, { updatedAt: Date.now() })
    );
    switchSession(blank.id);
  };

  /** Forgets a thread. Its chats on the server are the caller's to delete. */
  const remove = (id) => {
    const remaining = threads.filter((thread) => thread.id !== id);
    setThreads(remaining);
    if (id !== sessionId) return;
    const [latest] = [...remaining].sort((a, b) => b.updatedAt - a.updatedAt);
    switchSession(latest?.id ?? v4());
  };

  /**
   * Names a thread after its first message and previews its latest one.
   * @param {string} id
   * @param {object[]} history - the chat history as shown in the chat window
   */
  const record = (id, history = []) => {
    // A reply still streaming in is recorded once it is complete.
    const settled = history.filter(
      (message) => !message.pending && !message.animate && message.content
    );
    if (settled.length === 0) return;
    const first = settled.find((message) => message.role === "user");
    const last = settled[settled.length - 1];
    setThreads((prev) =>
      patchThread(prev, id, (thread) => ({
        title: thread.title ?? snippet(first?.content, TITLE_LENGTH),
        preview: snippet(last.content, PREVIEW_LENGTH),
        updatedAt: last.sentAt ? last.sentAt * 1000 : thread.updatedAt,
        unread: false,
      }))
    );
  };

  /**
   * Flags a thread whose reply finished after the visitor left it.
   * @param {string} id
   * @param {string} reply - the reply text
   */
  const markUnread = (id, reply) =>
    setThreads((prev) =>
      patchThread(prev, id, {
        preview: snippet(reply, PREVIEW_LENGTH),
        updatedAt: Date.now(),
        unread: true,
      })
    );

  const sorted = [...threads].sort((a, b) => b.updatedAt - a.updatedAt);

  return {
    enabled,
    threads: sorted,
    activeId: sessionId,
    hasUnread: sorted.some(
      (thread) => thread.unread && thread.id !== sessionId
    ),
    select,
    create,
    remove,
    record,
    markUnread,
  };
}
