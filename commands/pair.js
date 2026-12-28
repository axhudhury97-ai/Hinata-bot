export default {
  name: "pair",
  category: "LOVE",
  execute({ args }) {
    if (args.length < 2) return "ব্যবহার: -pair <নাম ১> <নাম ২>";
    const score = Math.floor(Math.random() * 51) + 50;
    return `💘 ${args[0]} ❤️ ${args[1]} — Match: ${score}%`;
  }
};
