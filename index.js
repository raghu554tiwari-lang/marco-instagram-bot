// ============================================================
// INSTAGRAM AI AUTO REPLY BOT — by Marco (@brainixofficial)
// Deploy on: Railway.app (FREE)
// AI: OpenAI GPT-3.5 (Free credits available)
// ============================================================

const express = require("express");
const axios = require("axios");
const app = express();
app.use(express.json());

// ─── CONFIG ─────────────────────────────────────────────────
const CONFIG = {
  VERIFY_TOKEN: "marco_bot_secret_123",
  PAGE_ACCESS_TOKEN: process.env.PAGE_ACCESS_TOKEN || "",
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",

  SYSTEM_PROMPT: `Tum ek friendly Instagram assistant ho jo @brainixofficial ke DMs handle karta hai.

Rules:
- Har message ka warm, human-jaisa reply do
- 2-3 sentences mein reply karo — short and sweet
- Hinglish use karo (Hindi + English mix) unless they write in English
- Kabhi mat bolna "I am an AI" — natural lago
- Emojis use karo naturally
- Agar koi product/price poochhe: "Iske baare mein detail share karta hoon! 📩"
- Agar collab poochhe: "Sure! Let's connect 🔥 Apna email bhej do"`,
};
// ────────────────────────────────────────────────────────────

// ─── WEBHOOK VERIFICATION ───────────────────────────────────
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === CONFIG.VERIFY_TOKEN) {
    console.log("✅ Webhook verified!");
    res.status(200).send(challenge);
  } else {
    console.log("❌ Webhook verification failed");
    res.sendStatus(403);
  }
});

// ─── INCOMING MESSAGE HANDLER ───────────────────────────────
app.post("/webhook", async (req, res) => {
  res.sendStatus(200);

  const body = req.body;
  if (body.object !== "instagram") return;

  for (const entry of body.entry || []) {
    for (const event of entry.messaging || []) {
      if (event.message?.is_echo) continue;

      const senderId = event.sender?.id;
      const messageText = event.message?.text;

      if (!senderId || !messageText) continue;

      console.log(`📩 New message from ${senderId}: "${messageText}"`);

      await showTyping(senderId);
      const aiReply = await getAIReply(messageText);
      await sleep(1500);
      await sendReply(senderId, aiReply);

      console.log(`✅ Replied: "${aiReply}"`);
    }
  }
});

// ─── OPENAI GPT REPLY FUNCTION ──────────────────────────────
async function getAIReply(userMessage) {
  try {
    const response = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-3.5-turbo",
        max_tokens: 150,
        messages: [
          { role: "system", content: CONFIG.SYSTEM_PROMPT },
          { role: "user", content: userMessage }
        ],
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${CONFIG.OPENAI_API_KEY}`,
        },
      }
    );

    return response.data.choices[0].message.content;
  } catch (error) {
    console.error("OpenAI API error:", error.response?.data || error.message);
    return "Hey! Abhi thoda busy hoon 😅 Thodi der mein reply karta hoon!";
  }
}

// ─── SEND INSTAGRAM DM ──────────────────────────────────────
async function sendReply(recipientId, message) {
  try {
    await axios.post(
      `https://graph.facebook.com/v19.0/me/messages`,
      {
        recipient: { id: recipientId },
        message: { text: message },
        messaging_type: "RESPONSE",
      },
      { params: { access_token: CONFIG.PAGE_ACCESS_TOKEN } }
    );
  } catch (error) {
    console.error("Send error:", error.response?.data || error.message);
  }
}

// ─── TYPING INDICATOR ───────────────────────────────────────
async function showTyping(recipientId) {
  try {
    await axios.post(
      `https://graph.facebook.com/v19.0/me/messages`,
      { recipient: { id: recipientId }, sender_action: "typing_on" },
      { params: { access_token: CONFIG.PAGE_ACCESS_TOKEN } }
    );
  } catch (e) {}
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ─── STATUS PAGE ────────────────────────────────────────────
app.get("/", (req, res) => {
  res.send(`
    <html><body style="font-family:sans-serif;background:#0a0a0f;color:#fff;padding:40px;text-align:center">
      <h1 style="color:#e1306c">⚡ Brainix Instagram Bot</h1>
      <p style="color:#888">Bot is <span style="color:#00e676;font-weight:bold">RUNNING</span> 🟢</p>
      <p style="color:#555">@brainixofficial ke saare DMs auto-reply ho rahe hain</p>
    </body></html>
  `);
});

// ─── START ──────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Bot running on port ${PORT}`);
  console.log(`📸 Instagram auto-reply: ACTIVE`);
  console.log(`🤖 AI: OpenAI GPT-3.5`);
});
