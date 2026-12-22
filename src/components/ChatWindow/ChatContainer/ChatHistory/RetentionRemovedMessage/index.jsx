import { ClockCounterClockwise } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

/**
 * Stands in for a message whose content was removed by the retention policy
 * of the AnythingLLM instance.
 * @param {"user"|"assistant"} props.role - whose message was removed
 */
export default function RetentionRemovedMessage({ role }) {
  const { t } = useTranslation();
  const isUser = role === "user";
  return (
    <div
      className={`allm-flex allm-items-center allm-gap-x-1.5 allm-px-5 allm-font-sans allm-text-slate-500 ${isUser ? "allm-justify-end allm-text-right" : "allm-justify-start"}`}
    >
      <ClockCounterClockwise size={14} className="allm-flex-shrink-0" />
      <p className="allm-m-0 allm-text-xs allm-leading-4 allm-italic">
        {isUser ? t("chat.prompt-removed") : t("chat.response-removed")}
      </p>
    </div>
  );
}
