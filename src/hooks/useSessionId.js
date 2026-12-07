import { useEffect, useState } from "react";
import { embedderSettings } from "../main";
import { v4 } from "uuid";

function storageKey() {
  return `allm_${embedderSettings?.settings?.embedId}_session_id`;
}

/**
 * The session the widget is chatting in, kept in localStorage.
 * @returns {[string, (id: string) => void]} the session id and a setter that
 * switches the widget to another session.
 */
export default function useSessionId() {
  const [sessionId, setSessionId] = useState("");

  useEffect(() => {
    function getOrAssignSessionId() {
      if (!window || !embedderSettings?.settings?.embedId) return;

      const currentId = window.localStorage.getItem(storageKey());
      if (!!currentId) {
        console.log(`Resuming session id`, currentId);
        setSessionId(currentId);
        return;
      }

      const newId = v4();
      console.log(`Registering new session id`, newId);
      window.localStorage.setItem(storageKey(), newId);
      setSessionId(newId);
    }
    getOrAssignSessionId();
  }, [window]);

  const switchSession = (id) => {
    window.localStorage.setItem(storageKey(), id);
    setSessionId(id);
  };

  return [sessionId, switchSession];
}
