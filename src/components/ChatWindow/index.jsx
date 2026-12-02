import ChatWindowHeader from "./Header";
import SessionId from "../SessionId";
import useChatHistory from "@/hooks/chat/useChatHistory";
import ChatContainer from "./ChatContainer";
import Sponsor from "../Sponsor";
import { ChatHistoryLoading } from "./ChatContainer/ChatHistory";
import ResetChat from "../ResetChat";
import ThreadsPanel from "../ThreadsPanel";
import { useState } from "react";

export default function ChatWindow({
  closeChat,
  settings,
  sessionId,
  threads = null,
  fullscreen = false,
  sidebarDocked = false,
}) {
  const { chatHistory, setChatHistory, loading } = useChatHistory(
    settings,
    sessionId
  );
  const [showThreads, setShowThreads] = useState(false);
  // When the sidebar is docked (fullscreen, wide screen) it already lists the
  // conversations, so the header button and overlay panel aren't needed.
  const openThreads =
    threads && !sidebarDocked ? () => setShowThreads(true) : null;
  // Keep the conversation at a readable width when the window fills the page.
  const contentWidth = fullscreen
    ? "allm-w-full allm-max-w-[820px] allm-mx-auto"
    : "";
  const threadsPanel = threads && showThreads && (
    <ThreadsPanel
      threads={threads}
      settings={settings}
      onClose={() => setShowThreads(false)}
    />
  );

  if (loading) {
    return (
      <div className="allm-flex allm-flex-col allm-h-full allm-relative">
        <ChatWindowHeader
          sessionId={sessionId}
          settings={settings}
          iconUrl={settings.brandImageUrl}
          closeChat={closeChat}
          setChatHistory={setChatHistory}
          openThreads={openThreads}
          hideBrand={sidebarDocked}
        />
        <ChatHistoryLoading />
        <div className="allm-pt-4 allm-pb-2 allm-h-fit allm-gap-y-1">
          <SessionId sessionId={sessionId} />
          {!sidebarDocked && <Sponsor settings={settings} />}
        </div>
      </div>
    );
  }

  setEventDelegatorForCodeSnippets();

  return (
    <div className="allm-flex allm-flex-col allm-h-full allm-relative">
      {threadsPanel}
      {!settings.noHeader && (
        <ChatWindowHeader
          sessionId={sessionId}
          settings={settings}
          iconUrl={settings.brandImageUrl}
          closeChat={closeChat}
          setChatHistory={setChatHistory}
          openThreads={openThreads}
          hideBrand={sidebarDocked}
        />
      )}
      <div className={`allm-flex-grow allm-overflow-y-auto ${contentWidth}`}>
        <ChatContainer
          sessionId={sessionId}
          settings={settings}
          knownHistory={chatHistory}
          onHistoryChange={
            threads
              ? (firstUserMessage, touched) =>
                  threads.recordActivity(sessionId, firstUserMessage, touched)
              : null
          }
        />
      </div>
      <div
        className={`allm-mt-4 allm-pb-4 allm-h-fit allm-gap-y-2 allm-z-10 ${contentWidth}`}
      >
        {!sidebarDocked && <Sponsor settings={settings} />}
        <ResetChat
          setChatHistory={setChatHistory}
          settings={settings}
          sessionId={sessionId}
          closeChat={closeChat}
          openThreads={openThreads}
        />
      </div>
    </div>
  );
}

// Enables us to safely markdown and sanitize all responses without risk of injection
// but still be able to attach a handler to copy code snippets on all elements
// that are code snippets.
function copyCodeSnippet(uuid) {
  const target = document.querySelector(`[data-code="${uuid}"]`);
  if (!target) return false;

  const markdown =
    target.parentElement?.parentElement?.querySelector(
      "pre:first-of-type"
    )?.innerText;
  if (!markdown) return false;

  window.navigator.clipboard.writeText(markdown);

  target.classList.add("allm-text-green-500");
  const originalText = target.innerHTML;
  target.innerText = "Copied!";
  target.setAttribute("disabled", true);

  setTimeout(() => {
    target.classList.remove("allm-text-green-500");
    target.innerHTML = originalText;
    target.removeAttribute("disabled");
  }, 2500);
}

// Listens and hunts for all data-code-snippet clicks.
function setEventDelegatorForCodeSnippets() {
  document?.addEventListener("click", function (e) {
    const target = e.target.closest("[data-code-snippet]");
    const uuidCode = target?.dataset?.code;
    if (!uuidCode) return false;
    copyCodeSnippet(uuidCode);
  });
}
