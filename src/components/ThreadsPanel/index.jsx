import ChatService from "@/models/chatService";
import AnythingLLMIcon from "@/assets/anything-llm-icon.svg";
import Sponsor from "../Sponsor";
import { Check, PencilSimple, Plus, Trash, X } from "@phosphor-icons/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

/**
 * "New chat" button plus the visitor's conversations (embed sessions).
 * Shared by the overlay panel (widget) and the docked sidebar (fullscreen).
 */
export function ThreadList({ threads, settings, onNavigate = () => {} }) {
  const { t } = useTranslation();

  const handleNew = () => {
    if (!threads.canCreateThread) return;
    threads.newThread();
    onNavigate();
  };

  const handleSelect = (threadId) => {
    threads.selectThread(threadId);
    onNavigate();
  };

  return (
    <>
      <div className="allm-px-[22px] allm-pt-4 allm-flex-shrink-0">
        <button
          type="button"
          onClick={handleNew}
          disabled={!threads.canCreateThread}
          style={{ backgroundColor: settings.buttonColor }}
          className="allm-w-full allm-flex allm-items-center allm-justify-center allm-gap-x-2 allm-h-[40px] allm-rounded-lg allm-border-none allm-text-white allm-text-[14px] allm-font-semibold hover:allm-cursor-pointer hover:allm-opacity-90 disabled:allm-opacity-50 disabled:allm-cursor-not-allowed"
        >
          <Plus size={16} weight="bold" />
          {settings.newThreadText || t("threads.new")}
        </button>
        {!threads.canCreateThread && (
          <p className="allm-mt-2 allm-mb-0 allm-text-xs allm-text-[#7A7D7E] allm-text-center">
            {t("threads.limit-reached")}
          </p>
        )}
      </div>

      <ul className="allm-list-none allm-m-0 allm-p-[22px] allm-pt-3 allm-flex allm-flex-col allm-gap-y-1 allm-overflow-y-auto allm-flex-grow">
        {threads.threads.map((thread) => (
          <ThreadItem
            key={thread.id}
            thread={thread}
            active={thread.id === threads.activeThreadId}
            onSelect={() => handleSelect(thread.id)}
            onRename={(title) => threads.renameThread(thread.id, title)}
            onDelete={async () => {
              await ChatService.resetEmbedChatSession(settings, thread.id);
              threads.removeThread(thread.id);
            }}
          />
        ))}
      </ul>
    </>
  );
}

/**
 * Overlay listing the visitor's conversations.
 * Rendered inside the chat window, covering it.
 */
export default function ThreadsPanel({ threads, settings, onClose }) {
  const { t } = useTranslation();

  return (
    <div
      id="anything-llm-threads-panel"
      className="allm-absolute allm-inset-0 allm-z-20 allm-bg-white allm-flex allm-flex-col allm-rounded-2xl allm-font-sans"
    >
      <div
        style={{ borderBottom: "1px solid #E9E9E9" }}
        className="allm-flex allm-items-center allm-justify-between allm-px-[22px] allm-h-[76px] allm-flex-shrink-0"
      >
        <p className="allm-m-0 allm-text-[16px] allm-font-bold allm-text-[#222628]">
          {settings.threadsText || t("threads.title")}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="allm-bg-transparent hover:allm-cursor-pointer allm-border-none hover:allm-bg-gray-100 allm-rounded-sm allm-text-slate-800/60"
          aria-label={t("threads.close")}
        >
          <X size={20} weight="bold" />
        </button>
      </div>
      <ThreadList threads={threads} settings={settings} onNavigate={onClose} />
    </div>
  );
}

/**
 * Always-visible conversation list docked to the left in fullscreen layout.
 */
export function ThreadsSidebar({ threads, settings }) {
  const { t } = useTranslation();

  return (
    <aside
      id="anything-llm-threads-sidebar"
      style={{ borderRight: "1px solid #E9E9E9" }}
      className="allm-w-[280px] allm-box-border allm-flex-shrink-0 allm-h-full allm-bg-[#F9FAFB] allm-flex allm-flex-col allm-font-sans"
    >
      <div
        style={{ borderBottom: "1px solid #E9E9E9" }}
        className="allm-flex allm-items-center allm-gap-x-3 allm-px-[22px] allm-h-[76px] allm-flex-shrink-0"
      >
        <img
          style={{ maxWidth: 40, maxHeight: 40 }}
          src={settings.brandImageUrl ?? AnythingLLMIcon}
          alt={settings.brandImageUrl ? "Brand" : "AnythingLLM Logo"}
        />
        <p className="allm-m-0 allm-text-[16px] allm-font-bold allm-text-[#222628] allm-truncate">
          {settings.threadsText || t("threads.title")}
        </p>
      </div>
      <ThreadList threads={threads} settings={settings} />
      <div className="allm-py-3 allm-flex-shrink-0">
        <Sponsor settings={settings} />
      </div>
    </aside>
  );
}

function ThreadItem({ thread, active, onSelect, onRename, onDelete }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(thread.title ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const label = thread.title || t("threads.untitled");

  const saveRename = (e) => {
    e?.preventDefault();
    if (draft.trim()) onRename(draft);
    setEditing(false);
  };

  const rowClass = `allm-flex allm-items-center allm-gap-x-2 allm-rounded-lg allm-px-3 allm-min-h-[40px] ${
    active ? "allm-bg-gray-100" : "hover:allm-bg-gray-50"
  }`;
  const iconButton =
    "allm-bg-transparent allm-border-none allm-p-1 allm-rounded-sm hover:allm-cursor-pointer hover:allm-bg-gray-200 allm-text-[#7A7D7E] allm-flex allm-items-center";

  if (editing) {
    return (
      <li className={rowClass}>
        <form
          onSubmit={saveRename}
          className="allm-flex allm-items-center allm-gap-x-2 allm-w-full"
        >
          <input
            autoFocus
            value={draft}
            maxLength={60}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
            aria-label={t("threads.rename")}
            className="allm-flex-grow allm-min-w-0 allm-text-[14px] allm-border allm-border-gray-300 allm-rounded-md allm-px-2 allm-py-1 allm-outline-none"
          />
          <button
            type="submit"
            className={iconButton}
            aria-label={t("threads.rename")}
          >
            <Check size={16} weight="bold" />
          </button>
        </form>
      </li>
    );
  }

  if (confirmDelete) {
    return (
      <li className={rowClass}>
        <p className="allm-m-0 allm-flex-grow allm-text-[13px] allm-text-[#222628]">
          {t("threads.delete-confirm")}
        </p>
        <button
          type="button"
          onClick={onDelete}
          className="allm-bg-transparent allm-border-none allm-text-[13px] allm-font-semibold allm-text-red-600 hover:allm-cursor-pointer hover:allm-underline"
        >
          {t("threads.delete")}
        </button>
        <button
          type="button"
          onClick={() => setConfirmDelete(false)}
          className={iconButton}
          aria-label={t("threads.cancel")}
        >
          <X size={16} />
        </button>
      </li>
    );
  }

  return (
    <li className={rowClass}>
      <button
        type="button"
        onClick={onSelect}
        title={label}
        aria-current={active ? "true" : undefined}
        className={`allm-flex-grow allm-min-w-0 allm-text-left allm-bg-transparent allm-border-none allm-p-0 allm-py-2 hover:allm-cursor-pointer allm-text-[14px] allm-truncate ${
          thread.title
            ? "allm-text-[#222628]"
            : "allm-text-[#7A7D7E] allm-italic"
        } ${active ? "allm-font-semibold" : ""}`}
      >
        {label}
      </button>
      {thread.title && (
        <button
          type="button"
          onClick={() => {
            setDraft(thread.title);
            setEditing(true);
          }}
          className={iconButton}
          aria-label={t("threads.rename")}
        >
          <PencilSimple size={16} />
        </button>
      )}
      <button
        type="button"
        onClick={() => setConfirmDelete(true)}
        className={iconButton}
        aria-label={t("threads.delete")}
      >
        <Trash size={16} />
      </button>
    </li>
  );
}
