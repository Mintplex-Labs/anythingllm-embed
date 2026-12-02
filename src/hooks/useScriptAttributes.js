import { useEffect, useState } from "react";
import { embedderSettings } from "../main";

const DEFAULT_SETTINGS = {
  embedId: null, //required
  baseApiUrl: null, // required

  // Override properties that can be defined.
  prompt: null, // override
  model: null, // override
  temperature: null, //override
  showThoughts: false, // show the AI's thought process in responses.

  // style parameters
  chatIcon: "plus",
  brandImageUrl: null, // will be forced into 100x50px container
  greeting: null, // empty chat window greeting.
  buttonColor: "#262626", // must be hex color code
  userBgColor: "#2C2F35", // user text bubble color
  assistantBgColor: "#2563eb", // assistant text bubble color
  noSponsor: null, // Shows sponsor in footer of chat
  sponsorText: "Powered by AnythingLLM", // default sponsor text
  sponsorLink: "https://anythingllm.com", // default sponsor link
  position: "bottom-right", // position of chat button/window
  assistantName: "AnythingLLM Chat Assistant", // default assistant name
  assistantIcon: null, // default assistant icon
  windowHeight: null, // height of chat window in number:css-prefix
  windowWidth: null, // width of chat window in number:css-prefix
  textSize: null, // text size in px (number only)
  noHeader: null, // If set, hide the header above the chatbox
  language: "en", // language of chat interface
  sendMessageText: null, // override text for send message button
  resetChatText: null, // override text for reset chat button
  threadsText: null, // override title of the conversations panel
  newThreadText: null, // override text for the new conversation button

  // behaviors
  layout: "widget", // or "fullscreen" - fills the page, always open, conversations docked on the left
  container: null, // fullscreen only: CSS selector of an element to render inside instead of covering the window
  threads: "off", // or "on" - lets visitors keep multiple conversations
  maxThreads: 10, // max conversations kept per visitor when threads are on
  openOnLoad: "off", // or "on"
  supportEmail: null, // string of email for contact
  username: null, // The display or readable name set on a script
  defaultMessages: [], // list of strings for default messages.
};

export default function useGetScriptAttributes() {
  const [settings, setSettings] = useState({
    loaded: false,
    ...DEFAULT_SETTINGS,
  });

  useEffect(() => {
    function fetchAttribs() {
      if (!document) return false;
      if (
        !embedderSettings.settings.baseApiUrl ||
        !embedderSettings.settings.embedId
      )
        throw new Error(
          "[AnythingLLM Embed Module::Abort] - Invalid script tag setup detected. Missing required parameters for boot!"
        );

      const parsed = parseAndValidateEmbedSettings(embedderSettings.settings);
      const layout = parsed.layout === "fullscreen" ? "fullscreen" : "widget";
      setSettings({
        ...DEFAULT_SETTINGS,
        ...parsed,
        layout,
        // Fullscreen is built around the conversations sidebar, so threads
        // are on unless the embedder explicitly sets data-threads="off".
        threads: parsed.threads ?? (layout === "fullscreen" ? "on" : "off"),
        loaded: true,
      });
    }
    fetchAttribs();
  }, [document]);

  return settings;
}

const validations = {
  _fallbacks: {
    defaultMessages: [],
    maxThreads: 10,
  },

  maxThreads: function (value = null) {
    const parsed = parseInt(value, 10);
    if (isNaN(parsed) || parsed < 1) {
      console.error(
        "AnythingLLMEmbed",
        "Invalid max-threads attribute value. Must be a positive number."
      );
      return this._fallbacks.maxThreads;
    }
    return Math.min(parsed, 50);
  },

  defaultMessages: function (value = null) {
    if (typeof value !== "string") return this._fallbacks.defaultMessages;
    try {
      const list = value.split(",");
      if (
        !Array.isArray(list) ||
        list.length === 0 ||
        !list.every((v) => typeof v === "string" && v.length > 0)
      )
        throw new Error(
          "Invalid default-messages attribute value. Must be array of strings"
        );
      return list.map((v) => v.trim());
    } catch (e) {
      console.error("AnythingLLMEmbed", e);
      return this._fallbacks.defaultMessages;
    }
  },
};

function parseAndValidateEmbedSettings(settings = {}) {
  const validated = {};
  for (let [key, value] of Object.entries(settings)) {
    if (!validations.hasOwnProperty(key)) {
      validated[key] = value;
      continue;
    }

    const validatedValue = validations[key](value);
    validated[key] = validatedValue;
  }

  return validated;
}
