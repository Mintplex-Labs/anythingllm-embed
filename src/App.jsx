import useGetScriptAttributes from "@/hooks/useScriptAttributes";
import useSessionId from "@/hooks/useSessionId";
import useThreads from "@/hooks/useThreads";
import useOpenChat from "@/hooks/useOpen";
import Head from "@/components/Head";
import OpenButton from "@/components/OpenButton";
import ChatWindow from "./components/ChatWindow";
import { ThreadsSidebar } from "./components/ThreadsPanel";
import useIsNarrowScreen from "@/hooks/useIsNarrowScreen";
import { embedderSettings } from "./main";
import { useEffect } from "react";
import { I18nextProvider } from "react-i18next";
import i18next from "@/i18n";

export default function App() {
  const { isChatOpen, toggleOpenChat } = useOpenChat();
  const embedSettings = useGetScriptAttributes();
  const legacySessionId = useSessionId();
  const threads = useThreads(embedSettings);
  const sessionId = threads.enabled ? threads.activeThreadId : legacySessionId;
  const isNarrow = useIsNarrowScreen();

  useEffect(() => {
    if (embedSettings.openOnLoad === "on") {
      toggleOpenChat(true);
    }
  }, [embedSettings.loaded]);

  if (!embedSettings.loaded) return null;

  if (embedSettings.layout === "fullscreen") {
    // Sidebar docks on wide screens; on narrow ones ChatWindow falls back to
    // the slide-over conversations panel opened from the header.
    const dockSidebar = threads.enabled && !isNarrow;
    return (
      <I18nextProvider i18n={i18next}>
        <Head />
        <div
          id="anything-llm-embed-chat-container"
          className={`${embedderSettings.inContainer ? "allm-absolute" : "allm-fixed allm-z-50"} allm-inset-0 allm-flex allm-bg-white allm-font-sans`}
        >
          {dockSidebar && (
            <ThreadsSidebar threads={threads} settings={embedSettings} />
          )}
          <main
            id="anything-llm-chat"
            className="allm-flex-grow allm-min-w-0 allm-h-full allm-flex allm-flex-col allm-relative"
          >
            {!!sessionId && (
              <ChatWindow
                key={sessionId}
                closeChat={null}
                settings={embedSettings}
                sessionId={sessionId}
                threads={threads.enabled ? threads : null}
                fullscreen={true}
                sidebarDocked={dockSidebar}
              />
            )}
          </main>
        </div>
      </I18nextProvider>
    );
  }

  const positionClasses = {
    "bottom-left": "allm-bottom-0 allm-left-0 allm-ml-4",
    "bottom-right": "allm-bottom-0 allm-right-0 allm-mr-4",
    "top-left": "allm-top-0 allm-left-0 allm-ml-4 allm-mt-4",
    "top-right": "allm-top-0 allm-right-0 allm-mr-4 allm-mt-4",
  };

  const position = embedSettings.position || "bottom-right";
  const windowWidth = embedSettings.windowWidth ?? "400px";
  const windowHeight = embedSettings.windowHeight ?? "700px";

  return (
    <I18nextProvider i18n={i18next}>
      <Head />
      <div
        id="anything-llm-embed-chat-container"
        className={`allm-fixed allm-inset-0 allm-z-50 ${isChatOpen ? "allm-block" : "allm-hidden"}`}
      >
        <div
          style={{
            maxWidth: windowWidth,
            maxHeight: windowHeight,
            height: "100%",
          }}
          className={`allm-h-full allm-w-full allm-bg-white allm-fixed allm-bottom-0 allm-right-0 allm-mb-4 allm-md:mr-4 allm-rounded-2xl allm-border allm-border-gray-300 allm-shadow-[0_4px_14px_rgba(0,0,0,0.25)] allm-flex allm-flex-col ${positionClasses[position]}`}
          id="anything-llm-chat"
        >
          {isChatOpen && !!sessionId && (
            <ChatWindow
              key={sessionId}
              closeChat={() => toggleOpenChat(false)}
              settings={embedSettings}
              sessionId={sessionId}
              threads={threads.enabled ? threads : null}
            />
          )}
        </div>
      </div>
      {!isChatOpen && (
        <div
          id="anything-llm-embed-chat-button-container"
          className={`allm-fixed allm-bottom-0 ${positionClasses[position]} allm-mb-4 allm-z-50`}
        >
          <OpenButton
            settings={embedSettings}
            isOpen={isChatOpen}
            toggleOpen={() => toggleOpenChat(true)}
          />
        </div>
      )}
    </I18nextProvider>
  );
}
