export default {
  name: "gpt",
  category: "AI",
  execute({ args }) {
    const prompt = args.join(" ").trim();
    if (!prompt) return "ব্যবহার: -gpt <প্রশ্ন>";
    return `🤖 Prompt: "${prompt}"\n(এখানে আপনার AI API কানেক্ট করুন)`;
  }
};
