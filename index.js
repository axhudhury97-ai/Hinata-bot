import "dotenv/config";
import express from "express";
import login from "fca-unofficial";

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

function normalizeAppState(rawState) {
  const list = Array.isArray(rawState) ? rawState : [];
  const normalized = [];

  for (const cookie of list) {
    if (!cookie) continue;
    const key = cookie.key || cookie.name;
    if (!key || cookie.value === undefined) continue;

    const base = {
      key,
      value: cookie.value,
      path: cookie.path || "/",
      hostOnly: false,
    };

    normalized.push({ ...base, domain: ".facebook.com" });
    normalized.push({ ...base, domain: ".messenger.com" });
  }

  return normalized;
}

function startBot() {
  const rawAppState = process.env.APPSTATE_JSON;
  if (!rawAppState) {
    console.error("APPSTATE_JSON is missing in environment variables.");
    return;
  }

  let appState;
  try {
    appState = normalizeAppState(JSON.parse(rawAppState));
  } catch (err) {
    console.error("APPSTATE_JSON parse error:", err.message);
    return;
  }

  login({ appState }, (err, api) => {
    if (err) {
      console.error("FCA login failed:", err);
      return;
    }

    console.log("FCA logged in!");
    api.setOptions({ listenEvents: true, selfListen: false });

    api.listenMqtt((listenErr, event) => {
      if (listenErr || !event) return;
      if (event.type === "message" || event.type === "message_reply") {
        const body = (event.body || "").trim();
        if (body === "/ping") {
          api.sendMessage("Pong!", event.threadID, event.messageID);
        }
      }
    });
  });
}

app.listen(PORT, () => {
  console.log(`Health server listening on port ${PORT}`);
  startBot();
});
