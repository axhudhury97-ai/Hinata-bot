import fs from "fs";
import path from "path";

export default {
  name: "help",
  category: "SYSTEM",
  execute({ config, commandsDir }) {
    const categories = {};
    let totalCommands = 0;

    for (const folder of fs.readdirSync(commandsDir)) {
      const folderPath = path.join(commandsDir, folder);
      if (!fs.statSync(folderPath).isDirectory()) continue;

      const files = fs
        .readdirSync(folderPath)
        .filter((f) => f.endsWith(".js"))
        .map((f) => f.replace(".js", "").toUpperCase());

      if (files.length) {
        const label = folder.replace(/-/g, " ").toUpperCase();
        categories[label] = files;
        totalCommands += files.length;
      }
    }

    const out = [
      `╔══════════════════════════════╗`,
      `║       ✦ HELP MENU ✦          ║`,
      `╚══════════════════════════════╝`,
      `👑 BOT NAME: ${config.botName}`,
      `⚡ FRAMEWORK: ${config.framework}`,
      `🔧 FCA: ${config.fca}`,
      `📦 VERSION: ${config.version}`,
      ``,
      `✦ TOTAL COMMANDS: ${totalCommands}`,
      `✦ TOTAL CATEGORIES: ${Object.keys(categories).length}`,
      `✦ PREFIX: ${config.prefix}`,
      `✦ DEVELOPER: ${config.developer}`,
      ``
    ];

    for (const [cat, cmds] of Object.entries(categories)) {
      out.push(`┌─ 『 ${cat} 』`);
      cmds.forEach((cmd, i) => out.push(`│ ${i + 1}. ${cmd}`));
      out.push(`└────────────────────`);
    }

    out.push(``);
    out.push(`✦ COMMAND DETAILS`);
    out.push(`TYPE: ${config.prefix}help [COMMAND]`);
    out.push(`EXAMPLE: ${config.prefix}help gpt`);
    out.push(`✦ POWERED BY ${config.developer}`);
    return out.join("\n");
  }
};
