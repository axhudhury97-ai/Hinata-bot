import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import login from "fca-unofficial";
import "dotenv/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.join(__dirname, "config.json");
const config = fs.existsSync(configPath)
  ? JSON.parse(fs.readFileSync(configPath, "utf8"))
  : { botName: "Hinata", version: "1.0.0", prefix: "/" };

const prefix = process.env.PREFIX || config.prefix || "/";

const app = express();
app.use(express.json());

const commandsDir = path.join(__dirname, "commands");
const commands = new Map();

async function loadFolderCommands(dirPath) {
  if (!fs.existsSync(dirPath)) return;

  for (const entry of fs.readdirSync(dirPath)) {
    const fullPath = path.join(dirPath, entry);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      await loadFolderCommands(fullPath);
      continue;
    }

    if (!entry.endsWith(".js")) continue;

    try {
      const fileUrl = pathToFileURL(fullPath).href;
      const mod = await import(`${fileUrl}?t=${Date.now()}`);
      const cmd = mod.default || mod;
      if (cmd?.name) {
        commands.set(cmd.name.toLowerCase(), cmd);
      }
    } catch (err) {
      console.error(`Error loading ${entry}:`, err.message);
    }
  }
}

async function loadCommands() {
  commands.clear();
  if (!fs.existsSync(commandsDir)) {
    fs.mkdirSync(commandsDir, { recursive: true });
  }
  await loadFolderCommands(commandsDir);
}

await loadCommands();

app.get("/", (req, res) => {
  res.status(200).send(`${config.botName || "Bot"} is live`);
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    botName: config.botName,
    version: config.version,
    prefix,
    commandsLoaded: commands.size,
  });
});

const port = Number(process.env.PORT || config.port || 3000);
app.listen(port, () => {
  console.log(
    `${config.botName} v${config.version} started on port ${port} (${commands.size} commands loaded)`
  );
});

function startBot() {
  const rawAppState = process.env.APPSTATE_JSON;
  if (!rawAppState) {
    console.error("Missing APPSTATE_JSON environment variable.");
    return;
  }

  let appState;
  try {
    appState = JSON.parse(rawAppState);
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

    api.listenMqtt(async (listenErr, event) => {
      if (listenErr) {
        console.error("listenMqtt error:", listenErr);
        return;
      }

      if (event.type !== "message" && event.type !== "message_reply") return;
      const body = (event.body || "").trim();
      if (!body.startsWith(prefix)) return;

      const [rawCmd, ...args] = body.slice(prefix.length).trim().split(/\s+/);
      const cmdName = (rawCmd || "").toLowerCase();

      if (cmdName === "ping") {
        api.sendMessage("Pong!", event.threadID, event.messageID);
        return;
      }

      const cmd = commands.get(cmdName);
      if (!cmd) return;

      try {
        const reply = await cmd.execute({ api, event, args, config, commandsDir });
        if (reply) {
          api.sendMessage(String(reply), event.threadID, event.messageID);
        }
      } catch (cmdErr) {
        api.sendMessage(
          `⚠️ কমান্ড রান করতে এরর: ${cmdErr.message}`,
          event.threadID,
          event.messageID
        );
      }
    });
  });
}

startBot();
