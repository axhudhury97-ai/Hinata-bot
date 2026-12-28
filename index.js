
import express from "express";
import "dotenv/config";

const app = express();
app.use(express.json());

const BOT_NAME = "HINATA BOT";
const PREFIX = "-";

const commands = {
  help: "Show all available commands",
  ping: "Check bot status",
  info: "Show bot information",
  uptime: "Check bot uptime",
  rules: "Show group rules",
  quiz: "Start a quiz",
  rank: "Show ranking",
  ai: "AI chat feature (not connected yet)",
  gpt: "GPT feature (not connected yet)",
  profile: "Profile information",
  uid: "User ID information"
};

const startTime = Date.now();

function getHelp() {
  return `
╔══════ HINATA BOT ══════╗
✨ HEY! I'M ALIVE

🤖 BOT: ${BOT_NAME}
⚡ PREFIX: ${PREFIX}

       ✦ HELP MENU ✦

${Object.entries(commands)
  .map(([name, description]) =>
    `${PREFIX}${name} - ${description}`
  ).join("\n")}

╚═══════════════════════╝
`;
}

function handleCommand(message) {
  const text = message.trim();
  if (!text.startsWith(PREFIX)) return "Unknown message";

  const [command] = text.slice(1).split(" ");
  const cmd = command.toLowerCase();

  switch (cmd) {
    case "help":
      return getHelp();

    case "ping":
      return "✨ HINATA BOT IS ALIVE!";

    case "info":
      return `Bot: ${BOT_NAME}\nVersion: 1.0.0`;

    case "uptime":
      return `Uptime: ${Math.floor(
        (Date.now() - startTime) / 1000
      )} seconds`;

    case "rules":
      return "Please respect all group members.";

    default:
      return "Command not found. Type -help";
  }
}

app.get("/", (req, res) => {
  res.send(`<pre>${getHelp()}</pre>`);
});

app.get("/health", (req, res) => {
  res.json({
    bot: BOT_NAME,
    status: "online"
  });
});

app.post("/command", (req, res) => {
  const { message } = req.body;

  if (typeof message !== "string") {
    return res.status(400).json({
      error: "Message is required"
    });
  }

  res.json({
    reply: handleCommand(message)
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`${BOT_NAME} started on port ${PORT}`);
});
