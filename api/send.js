export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  }

  try {
    const { action, user, pass, selectedClass, presentCount, lateList = [], absentList = [], note } = req.body;

    const rawUsers = process.env.APP_USERS || "";
    const validUsers = {};
    rawUsers.split(",").forEach(pair => {
      const [u, p] = pair.split(":");
      if (u && p) validUsers[u.trim()] = p.trim();
    });

    if (!validUsers[user] || validUsers[user] !== pass) {
      return res.status(401).json({ ok: false, error: "Login yoki parol xato" });
    }

    if (action === "login") {
      return res.status(200).json({ ok: true });
    }

    const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Tashkent" }));
    const dateStr = now.toLocaleDateString("uz-UZ");
    const timeStr = now.toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" });

    let message = `🏫 *MAKTAB DAVOMAT HISOBOTI*\n`;
    message += `📅 Sana: ${dateStr} | ⏰ Vaqt: ${timeStr}\n`;
    message += `🎓 Sinf: *${selectedClass}*\n`;
    message += `👤 Mas’ul: ${user}\n\n`;
    message += `✅ Keldi: *${presentCount} ta*\n`;
    message += `⏰ Kechikdi: *${lateList.length} ta*\n`;
    message += `❌ Kelmadi: *${absentList.length} ta*\n`;

    if (lateList.length > 0) {
      message += `\n⚠️ *Kechikkan o‘quvchilar:*\n`;
      lateList.forEach((name, i) => {
        message += `${i + 1}. ${name}\n`;
      });
    }

    if (absentList.length > 0) {
      message += `\n🚫 *Kelmagan o‘quvchilar:*\n`;
      absentList.forEach((name, i) => {
        message += `${i + 1}. ${name}\n`;
      });
    }

    if (lateList.length === 0 && absentList.length === 0) {
      message += `\n🎉 Bugun hamma o‘quvchilar o‘z vaqtida darsda!`;
    }

    if (note) {
      message += `\n📝 *Izoh:* ${note}`;
    }

    const botToken = process.env.BOT_TOKEN;
    const chatId = process.env.DIRECTOR_CHAT_ID;
    const apiUrl = "https://" + "api.telegram.org" + "/bot" + botToken + "/sendMessage";

    const tgResponse = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "Markdown"
      })
    });

    const tgData = await tgResponse.json();

    if (tgData.ok) {
      return res.status(200).json({ ok: true });
    } else {
      return res.status(400).json({ ok: false, error: tgData.description });
    }
  } catch (err) {
    return res.status(500).json({ ok: false, error: "Server xatosi" });
  }
}
