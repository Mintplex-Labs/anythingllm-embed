import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { parseStylesSrc } from "./utils/constants.js";
import { initI18n } from "./i18n.js";

const scriptSettings = Object.assign(
  {},
  document?.currentScript?.dataset || {}
);

// In fullscreen layout the chat can render inside a page element (given by
// data-container as a CSS selector) instead of covering the whole window.
// Falls back to the window overlay if the element can't be found.
function findContainer(settings = {}) {
  if (settings.layout !== "fullscreen" || !settings.container) return null;
  try {
    return document.querySelector(settings.container);
  } catch {
    console.error(
      "AnythingLLMEmbed",
      `Invalid data-container selector: ${settings.container}`
    );
    return null;
  }
}

const containerElement = findContainer(scriptSettings);
const appElement = document.createElement("div");
if (containerElement) {
  appElement.style.position = "relative";
  appElement.style.height = "100%";
  appElement.style.width = "100%";
  containerElement.appendChild(appElement);
} else {
  document.body.appendChild(appElement);
}

export const embedderSettings = {
  settings: scriptSettings,
  inContainer: !!containerElement,
  stylesSrc: parseStylesSrc(document?.currentScript?.src),
  USER_STYLES: {
    msgBg: scriptSettings?.userBgColor ?? "#3DBEF5",
    base: `allm-text-white allm-rounded-t-[18px] allm-rounded-bl-[18px] allm-rounded-br-[4px] allm-mx-[20px]`,
  },
  ASSISTANT_STYLES: {
    msgBg: scriptSettings?.assistantBgColor ?? "#FFFFFF",
    base: `allm-text-[#222628] allm-rounded-t-[18px] allm-rounded-br-[18px] allm-rounded-bl-[4px] allm-mr-[37px] allm-ml-[9px]`,
  },
};

// Initialize i18n after settings are available
initI18n(scriptSettings);

const root = ReactDOM.createRoot(appElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
