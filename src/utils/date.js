import i18next from "@/i18n";

/**
 * Resolves the active i18next language into a locale list that the Intl API
 * accepts. Language codes may arrive with underscores (eg: `pt_BR`) from the
 * `data-language` script attribute, so they are normalized to BCP 47 hyphens.
 * Falls back to the browser default locale when the code is missing or invalid.
 * @returns {string[]}
 */
function resolveLocale() {
  try {
    return Intl.getCanonicalLocales(i18next.language?.replace(/_/g, "-"));
  } catch (e) {
    return [];
  }
}

export function formatDate(sentAt) {
  if (!sentAt) return "";

  try {
    const date = new Date(sentAt * 1000);
    const timeString = date.toLocaleTimeString(resolveLocale(), {
      hour: "numeric",
      minute: "2-digit",
    });
    return timeString;
  } catch (e) {
    return "";
  }
}

/**
 * Formats a unix timestamp as a short day label, eg: `Sat, Dec 9`.
 * @param {number} sentAt - unix timestamp in seconds
 * @returns {string}
 */
export function formatDay(sentAt) {
  if (!sentAt) return "";

  try {
    return new Date(sentAt * 1000).toLocaleDateString(resolveLocale(), {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  } catch (e) {
    return "";
  }
}

/**
 * Formats when a thread was last active, getting coarser with age: the time
 * for today, the weekday within the last week, and the date before that.
 * @param {number} timestamp - unix timestamp in milliseconds
 * @returns {string}
 */
export function formatRecent(timestamp) {
  if (!timestamp) return "";

  try {
    const date = new Date(timestamp);
    const locale = resolveLocale();
    const age = Date.now() - timestamp;
    const DAY = 24 * 60 * 60 * 1000;
    if (date.toDateString() === new Date().toDateString())
      return date.toLocaleTimeString(locale, {
        hour: "numeric",
        minute: "2-digit",
      });
    if (age < 7 * DAY)
      return date.toLocaleDateString(locale, { weekday: "short" });
    return date.toLocaleDateString(locale, { month: "short", day: "numeric" });
  } catch (e) {
    return "";
  }
}
