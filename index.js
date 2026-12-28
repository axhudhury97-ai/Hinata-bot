import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import "dotenv/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config = JSON.parse(
  fs.readFileSync(path.join(__dirname, "config.json"), "utf8")
);

const app = express();
app.use(express.json());

const commandsDir = path.join(__dirname, "commands");
const commands = new Map();

async function loadCommands() {
  commands.clear();
  if (!fs.existsSync(commandsDir)) {
    fs.mkdirSync(commandsDir, { recursive: true });
  }

  for (const file of fs.readdirSync(commandsDir).filter((f) => f.endsWith(".js"))) {
    try {
      const fileUrl = pathToFileURL(path.join(commandsDir, file)).href;
      const mod = await import(`${fileUrl}?t=${Date.now()}`);
      const cmd = mod.default || mod;
      if (cmd?.name) commands.set(cmd.name.toLowerCase(), cmd);
    } catch (err) {
      console.error(`Error loading ${file}:`, err.message);
    }
  }

  for (const folder of fs.readdirSync(commandsDir)) {
    const folderPath = path.join(commandsDir, folder);
    if (!fs.statSync(folderPath).isDirectory()) continue;

    for (const file of fs.readdirSync(folderPath).filter((f) => f.endsWith(".js"))) {
      try {
        const fileUrl = pathToFileURL(path.join(folderPath, file)).href;
        const mod = await import(`${fileUrl}?t=${Date.now()}`);
        const cmd = mod.default || mod;
        if (cmd?.name) commands.set(cmd.name.toLowerCase(), cmd);
      } catch (err) {
        console.error(`Error loading ${file}:`, err.message);
      }
    }
  }
}

await loadCommands();

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    botName: config.botName,
    version: config.version,
    commandsLoaded: commands.size
  });
});

app.post("/message", async (req, res) => {
  const text = (req.body?.text || "").trim();
  if (!text.startsWith(config.prefix)) return res.json({ reply: null });

  const [rawCmd, ...args] = text.slice(config.prefix.length).trim().split(/\s+/);
  const cmd = commands.get((rawCmd || "").toLowerCase());
  if (!cmd) return res.json({ reply: `❌ "${rawCmd}" কমান্ডটি পাওয়া যায়নি।` });

  try {
    const reply = await cmd.execute({ args, config, commandsDir });
    res.json({ reply });
  } catch (err) {
    res.json({ reply: `⚠️ কমান্ড রান করতে এরর: ${err.message}` });
  }
});

const port = config.port || process.env.PORT || 3000;
app.listen(port, () => {
  console.log(
    `${config.botName} v${config.version} started on port ${port} (${commands.size} commands loaded)`
  );
});
