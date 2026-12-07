import ChatService from "@/models/chatService";
import { embedderSettings } from "@/main";
import { contrastTextColor } from "@/utils/color";
import { formatRecent } from "@/utils/date";
import { Plus, Trash, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

/**
 * Panel that slides over the chat window from the left, listing the visitor's
 * threads so they can switch between them or start a new one.
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {ReturnType<import("@/hooks/useThreads").default>} props.threads
 * @param {object} props.settings - embed settings
 */
export default function ThreadsDrawer({ open, onClose, threads, settings }) {
  const { t } = useTranslation();
  const accent = embedderSettings.USER_STYLES.msgBg;

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  const deleteThread = async (id) => {
    await ChatService.resetEmbedChatSession(settings, id);
    threads.remove(id);
  };

  return (
    <div
      className={`allm-absolute allm-inset-0 allm-z-30 allm-rounded-2xl allm-overflow-hidden allm-font-sans ${open ? "" : "allm-pointer-events-none"}`}
    >
      <div
        onClick={onClose}
        className={`allm-absolute allm-inset-0 allm-bg-slate-950/30 allm-transition-opacity allm-duration-200 motion-reduce:allm-transition-none ${open ? "allm-opacity-100" : "allm-opacity-0"}`}
      />
      <div
        id="anything-llm-threads"
        role="dialog"
        aria-label={t("threads.title")}
        className={`allm-absolute allm-inset-y-0 allm-left-0 allm-box-border allm-w-[300px] allm-max-w-[85%] allm-bg-white allm-flex allm-flex-col allm-shadow-[4px_0_14px_rgba(0,0,0,0.15)] allm-transition-[transform,visibility] allm-duration-200 allm-ease-out motion-reduce:allm-transition-none ${open ? "allm-translate-x-0 allm-visible" : "-allm-translate-x-full allm-invisible"}`}
      >
        <div className="allm-flex allm-items-center allm-justify-between allm-flex-shrink-0 allm-box-border allm-h-[60px] allm-pl-5 allm-pr-4 allm-border-0 allm-border-b allm-border-solid allm-border-[#E9E9E9]">
          <p className="allm-m-0 allm-text-base allm-leading-6 allm-font-bold allm-text-slate-950">
            {t("threads.title")}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="allm-bg-transparent hover:allm-cursor-pointer allm-border-none allm-p-1 allm-flex allm-items-center hover:allm-bg-slate-100 active:allm-bg-slate-200 allm-rounded-md allm-text-slate-500 hover:allm-text-slate-700 allm-transition-colors"
            aria-label={t("threads.close")}
          >
            <X size={20} weight="bold" />
          </button>
        </div>
        <div className="allm-flex-shrink-0 allm-px-3 allm-pt-3">
          <button
            type="button"
            onClick={() => {
              threads.create();
              onClose();
            }}
            style={{
              backgroundColor: accent,
              color: contrastTextColor(accent),
            }}
            className="allm-border-none allm-cursor-pointer allm-box-border allm-w-full allm-h-9 allm-rounded-lg allm-flex allm-items-center allm-justify-center allm-gap-x-2 allm-font-sans allm-text-sm allm-leading-5 allm-font-semibold allm-transition-all hover:allm-brightness-90"
          >
            <Plus size={14} weight="bold" />
            {t("threads.new")}
          </button>
        </div>
        <ul className="allm-list-none allm-m-0 allm-p-3 allm-flex-1 allm-min-h-0 allm-overflow-y-auto allm-flex allm-flex-col allm-gap-y-1 allm-no-scroll">
          {threads.threads.map((thread) => (
            <Thread
              key={thread.id}
              thread={thread}
              active={thread.id === threads.activeId}
              accent={accent}
              canDelete={threads.threads.length > 1 || !!thread.title}
              onSelect={() => {
                threads.select(thread.id);
                onClose();
              }}
              onDelete={() => deleteThread(thread.id)}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

function Thread({ thread, active, accent, canDelete, onSelect, onDelete }) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const title = thread.title || t("threads.new");
  const unread = thread.unread && !active;

  return (
    <li
      onMouseLeave={() => setConfirming(false)}
      className={`allm-relative allm-flex-shrink-0 allm-box-border allm-rounded-lg allm-px-3 allm-py-2 allm-transition-colors ${active ? "allm-bg-slate-100" : "hover:allm-bg-slate-50"}`}
    >
      {/* Covers the row so the delete button can sit on it without nesting buttons. */}
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "true" : undefined}
        aria-label={title}
        className="allm-absolute allm-inset-0 allm-w-full allm-h-full allm-p-0 allm-border-none allm-bg-transparent allm-rounded-lg allm-cursor-pointer"
      />
      {active && (
        <span
          style={{ backgroundColor: accent }}
          className="allm-absolute allm-left-0 allm-top-2 allm-bottom-2 allm-w-[3px] allm-rounded-full"
        />
      )}
      <div className="allm-relative allm-pointer-events-none allm-flex allm-flex-col allm-gap-y-[2px]">
        <div className="allm-flex allm-items-center allm-gap-x-2">
          {unread && (
            <span
              style={{ backgroundColor: accent }}
              className="allm-flex-shrink-0 allm-w-2 allm-h-2 allm-rounded-full"
            />
          )}
          <p
            className={`allm-m-0 allm-flex-1 allm-min-w-0 allm-truncate allm-text-sm allm-leading-5 ${unread ? "allm-font-bold" : "allm-font-semibold"} ${thread.title ? "allm-text-slate-950" : "allm-text-slate-500"}`}
          >
            {title}
          </p>
          <p className="allm-m-0 allm-flex-shrink-0 allm-text-[10px] allm-leading-[15px] allm-tracking-[0.1px] allm-text-slate-500">
            {formatRecent(thread.updatedAt)}
          </p>
        </div>
        <div className="allm-flex allm-items-center allm-gap-x-2 allm-min-h-[20px]">
          <p className="allm-m-0 allm-flex-1 allm-min-w-0 allm-truncate allm-text-xs allm-leading-4 allm-text-slate-500">
            {thread.preview}
          </p>
          {canDelete && (
            <button
              type="button"
              onClick={() => (confirming ? onDelete() : setConfirming(true))}
              onBlur={() => setConfirming(false)}
              aria-label={t("threads.delete")}
              className={`allm-pointer-events-auto allm-flex-shrink-0 allm-border-none allm-bg-transparent allm-cursor-pointer allm-p-[3px] allm-rounded-md allm-flex allm-items-center allm-font-sans allm-text-xs allm-leading-4 allm-font-bold allm-transition-colors ${confirming ? "allm-text-red-600 hover:allm-bg-red-50" : "allm-text-slate-400 hover:allm-text-slate-700 hover:allm-bg-slate-200"}`}
            >
              {confirming ? t("threads.delete-confirm") : <Trash size={14} />}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
