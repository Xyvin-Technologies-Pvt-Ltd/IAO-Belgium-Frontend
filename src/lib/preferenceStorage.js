// Interface-state storage gated by Cookiebot "Preferences" consent.
// Without consent values live in memory only; localStorage is written only once consent is given.
const PREFERENCE_KEYS = [
  "theme-storage",
  "language",
  "intakeDetailsTab_",
  "batchDetailsTab_",
  "programActiveTab_",
  "locationsActiveTab",
  "planningActiveCity",
  "teacherActiveTab",
  "evaluationsActiveTab",
  "teacherPlanningActiveTab",
  "teacherScheduleActiveTab",
  "teacherThesisActiveTab:",
];

const memory = new Map();

const hasPreferenceConsent = () => window.Cookiebot?.consent?.preferences === true;

const isPreferenceKey = (key) => PREFERENCE_KEYS.some((prefix) => key.startsWith(prefix));

const clearStoredPreferences = () => {
  Object.keys(localStorage).filter(isPreferenceKey).forEach((key) => localStorage.removeItem(key));
};

export const preferenceStorage = {
  getItem: (key) => (memory.has(key) ? memory.get(key) : localStorage.getItem(key)),
  setItem: (key, value) => {
    memory.set(key, String(value));
    if (hasPreferenceConsent()) localStorage.setItem(key, value);
  },
  removeItem: (key) => {
    memory.delete(key);
    localStorage.removeItem(key);
  },
};

// Cookiebot fires these on every page load (for a stored choice) and whenever the visitor changes it.
window.addEventListener("CookiebotOnAccept", () => {
  if (hasPreferenceConsent()) memory.forEach((value, key) => localStorage.setItem(key, value));
  else clearStoredPreferences();
});
window.addEventListener("CookiebotOnDecline", clearStoredPreferences);
