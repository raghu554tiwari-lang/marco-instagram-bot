// ============================================================
// INSTAGRAM AI AUTO REPLY BOT — by Marco (@official_marco_22)
// Deploy on: Railway.app / Render.com (FREE)
// ============================================================

const express = require("express");
const axios = require("axios");
const app = express();
app.use(express.json());

// ─── CONFIG — Yahan apni values daal ───────────────────────
const CONFIG = {
  VERIFY_TOKEN: "marco_bot_secret_123",     // Koi bhi secret string rakh
  PAGE_ACCESS_TOKEN: "YOUR_PAGE_ACCESS_TOKEN_HERE",  // Meta se mila token
  CLAUDE_API_KEY: "YOUR_CLAUDE_API_KEY_HERE",         // Anthropic se lo
  BOT_NAME: "Marco Bot",
  INSTAGRAM_HANDLE: "@official_marco_22",

  // Bot ka personality / system prompt
  SYSTEM_PROMPT: `Tum ek friendly Instagram assistant ho jo ${this?.INSTAGRAM_HANDLE || "@official_marco_22"} ke DMs handle karta hai.

Rules:
- Har message ka warm, human-jaisa reply do
- 2-3 sentences mein reply karo — short and sweet
- Hinglish use karo (Hindi + English mix) unless they write in English
- Kabhi nahi bolna "I am an AI" — natural lgo
- Questions poochh to engage karo
- Emojis use karo naturally
- Agar koi product/price poochhe: "Iske baare mein detail DM mein share karta hoon! 📩"
- Agar collab poochhe: "Sure! Let's connect 🔥 Apna email bhej do"`,
};
// ───────────────────────────────────────────────────────────

// ─── WEBHOOK VERIFICATION (Meta ne verify karna hai) ───────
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
  res.sendStatus(200); // Immediately respond to Meta

  const body = req.body;
  if (body.object !== "instagram") return;

  for (const entry of body.entry || []) {
    for (const event of entry.messaging || []) {
      // Skip agar bot khud ka message hai
      if (event.message?.is_echo) continue;

      const senderId = event.sender?.id;
      const messageText = event.message?.text;

      if (!senderId || !messageText) continue;

      console.log(`📩 New message from ${senderId}: "${messageText}"`);

      // Typing indicator show karo (human feel)
      await showTyping(senderId);

      // Claude se AI reply lo
      const aiReply = await getClaudeReply(messageText);

      // Thoda wait karo (natural feel)
      await sleep(1500);

      // Reply bhejo
      await sendReply(senderId, aiReply);

      console.log(`✅ Replied: "${aiReply}"`);
    }
  }
});

// ─── CLAUDE AI REPLY FUNCTION ───────────────────────────────
async function getClaudeReply(userMessage) {
  try {
    const response = await axios.post(
      "https://api.anthropic.com/v1/messages",
      {
        model: "claude-sonnet-4-20250514",
        max_tokens: 150,
        system: CONFIG.SYSTEM_PROMPT,
        messages: [{ role: "user", content: userMessage }],
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-api-key": CONFIG.CLAUDE_API_KEY,
          "anthropic-version": "2023-06-01",
        },
      }
    );

    return response.data.content[0].text;
  } catch (error) {
    console.error("Claude API error:", error.response?.data || error.message);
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
      {
        params: { access_token: CONFIG.PAGE_ACCESS_TOKEN },
      }
    );
  } catch (error) {
    console.error("Send message error:", error.response?.data || error.message);
  }
}

// ─── TYPING INDICATOR ───────────────────────────────────────
async function showTyping(recipientId) {
  try {
    await axios.post(
      `https://graph.facebook.com/v19.0/me/messages`,
      {
        recipient: { id: recipientId },
        sender_action: "typing_on",
      },
      { params: { access_token: CONFIG.PAGE_ACCESS_TOKEN } }
    );
  } catch (e) {}
}

// ─── HELPER ─────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ─── STATUS PAGE ────────────────────────────────────────────
app.get("/", (req, res) => {
  res.send(`
    <html><body style="font-family:sans-serif;background:#0a0a0f;color:#fff;padding:40px;text-align:center">
      <h1 style="color:#e1306c">⚡ Marco Instagram Bot</h1>
      <p style="color:#888">Bot is <span style="color:#00e676;font-weight:bold">RUNNING</span> 🟢</p>
      <p style="color:#555">@official_marco_22 ke saare DMs auto-reply ho rahe hain</p>
      <p style="color:#333;font-size:12px;margin-top:40px">Webhook: /webhook | Status: Active</p>
    </body></html>
  `);
});

// ─── START SERVER ───────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 Marco Bot running on port ${PORT}`);
  console.log(`📸 Instagram auto-reply: ACTIVE`);
  console.log(`🤖 AI: Claude Sonnet`);
  console.log(`✅ Webhook URL: https://YOUR-APP.railway.app/webhook\n`);
});
