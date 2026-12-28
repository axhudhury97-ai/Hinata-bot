import "dotenv/config";
import express from "express";
import login from "fca-unofficial";

const app = express();
const PORT = process.env.PORT || 3000;

const MOBILE_USER_AGENT =
  process.env.FB_USER_AGENT ||
  "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36";

const ALLOWED_KEYS = new Set([
  "c_user",
  "xs",
  "datr",
  "fr",
  "sb",
  "locale",
  "wd",
  "vpd",
  "fbl_st",
  "pas",
  "wl_cbv",
]);

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

function normalizeAppState(rawState) {
  if (!Array.isArray(rawState)) return [];

  const deduped = new Map();

  for (const cookie of rawState) {
    if (!cookie || typeof cookie !== "object") continue;

    const domain = String(cookie.domain || "").toLowerCase();
    const isFbDomain =
      domain.endsWith("facebook.com") || domain.endsWith("messenger.com");
    if (domain && !isFbDomain) continue;

    const key = String(cookie.key || cookie.name || "").trim();
    if (!key || !ALLOWED_KEYS.has(key)) continue;

    const value = cookie.value === undefined || cookie.value === null
      ? ""
      : String(cookie.value).trim();
    if (!value) continue;

    deduped.set(key, {
      key,
      value,
      domain: ".facebook.com",
      path: cookie.path || "/",
      hostOnly: false,
    });
  }

  return Array.from(deduped.values());
}

function startBot() {
  const rawAppState = process.env.APPSTATE_JSON;
  if (!rawAppState) {
    console.error("APPSTATE_JSON is missing in environment variables.");
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(rawAppState);
  } catch (err) {
    console.error("APPSTATE_JSON parse error:", err.message);
    return;
  }

  const appState = normalizeAppState(parsed);
  const hasCoreSession =
    appState.some((c) => c.key === "c_user") &&
    appState.some((c) => c.key === "xs");

  if (!hasCoreSession) {
    console.error("APPSTATE_JSON missing c_user or xs cookie.");
    return;
  }

  login(
    { appState },
    {
      userAgent: MOBILE_USER_AGENT,
      forceLogin: false,
      listenEvents: true,
      selfListen: false,
    },
    (err, api) => {
      if (err) {
        console.error("FCA login failed:", err);
        return;
      }

      console.log("FCA logged in!");
      api.setOptions({
        userAgent: MOBILE_USER_AGENT,
        listenEvents: true,
        selfListen: false,
        updatePresence: false,
      });

      api.listenMqtt((listenErr, event) => {
        if (listenErr) {
          console.error("listenMqtt error:", listenErr);
          return;
        }
        if (!event) return;

        if (event.type === "message" || event.type === "message_reply") {
          const body = (event.body || "").trim();
          if (body === "/ping") {
            api.sendMessage("Pong!", event.threadID, event.messageID, (sendErr) => {
              if (sendErr) console.error("sendMessage error:", sendErr);
            });
          }
        }
      });
    }
  );
}

app.listen(PORT, () => {
  console.log(`Health server listening on port ${PORT}`);
  startBot();
});
