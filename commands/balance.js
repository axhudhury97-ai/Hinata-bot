export default {
  name: "balance",
  category: "ECONOMY",
  execute({ args }) {
    const user = args[0] || "আপনি";
    return `💰 ${user}-এর বর্তমান ব্যালেন্স: 0 কয়েন (DB/JSON কানেক্ট করলে লাইভ দেখাবে)`;
  }
};
