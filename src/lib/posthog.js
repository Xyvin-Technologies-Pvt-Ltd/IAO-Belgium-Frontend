import posthog from "posthog-js";

// No token (local dev without it, UAT) means nothing is tracked.
const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;

// Nothing is sent or stored until the visitor accepts Cookiebot "Statistics" cookies.
const syncConsent = () => {
  if (!window.Cookiebot?.consent?.statistics) {
    if (posthog.__loaded) posthog.opt_out_capturing();
    return;
  }
  if (!posthog.__loaded) {
    posthog.init(token, {
      api_host: "https://eu.i.posthog.com",
      defaults: "2026-08-30",
      // Screens show student personal data; enable replay only after a privacy review.
      disable_session_recording: true,
    });
  }
  if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing();
};

// Cookiebot fires these on every page load (for a stored choice) and whenever the visitor changes it.
if (token) {
  window.addEventListener("CookiebotOnAccept", syncConsent);
  window.addEventListener("CookiebotOnDecline", syncConsent);
}
