
const express = require("express");
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  Browsers
} = require("@whiskeysockets/baileys");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 8080;
const PAIR_TOKEN = process.env.PAIR_TOKEN;

let sock = null;
let starting = false;

async function startBot() {
  if (starting || sock) return;
  starting = true;

  try {
    const { state, saveCreds } =
      await useMultiFileAuthState("auth_info");

    sock = makeWASocket({
      auth: state,
      printQRInTerminal: false,
      browser: Browsers.ubuntu("Chrome")
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", ({ connection, lastDisconnect }) => {
      if (connection === "open") {
        console.log("POWER AVI CONNECTED!");
      }

      if (connection === "close") {
        const code = lastDisconnect?.error?.output?.statusCode;
        sock = null;

        if (code !== DisconnectReason.loggedOut) {
          setTimeout(startBot, 5000);
        } else {
          console.log("Logged out. Pair again.");
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;

      for (const msg of messages) {
        if (!msg.message || msg.key.fromMe) continue;

        const jid = msg.key.remoteJid;
        if (!jid || jid === "status@broadcast") continue;

        const content = msg.message;
        const text =
          content.conversation ||
          content.extendedTextMessage?.text ||
          "";

        const cmd = text.trim().toLowerCase();

        try {
          if (cmd === ".menu" || cmd === ".help") {
            await sock.sendMessage(jid, {
              text: `╭━━〔 ⚠️ POWER AVI 〕━━╮
┃
┃ 👑 Owner : POWER AVI
┃ 🤖 WhatsApp Bot
┃ 💗 Pink Hacker Theme
┃
┣━━〔 MAIN MENU 〕━━
┃
┃ ➠ .menu
┃ ➠ .ping
┃ ➠ .alive
┃ ➠ .owner
┃ ➠ .help
┃
╰━━━━━━━━━━━━━━━━━━╯`
            }, { quoted: msg });
          }

          else if (cmd === ".ping") {
            await sock.sendMessage(jid, {
              text: "🏓 PONG!\n⚡ POWER AVI is Online!"
            }, { quoted: msg });
          }

          else if (cmd === ".alive") {
            await sock.sendMessage(jid, {
              text: "⚠️ POWER AVI IS ALIVE!\n💗 Status: Online"
            }, { quoted: msg });
          }

          else if (cmd === ".owner") {
            await sock.sendMessage(jid, {
              text: "👑 OWNER: POWER AVI"
            }, { quoted: msg });
          }

        } catch (err) {
          console.log("Command error:", err);
        }
      }
    });

  } catch (err) {
    console.log("START ERROR:", err);
    sock = null;
    setTimeout(startBot, 5000);
  } finally {
    starting = false;
  }
}

app.get("/", (req, res) => {
  res.send("⚠️ POWER AVI Backend Running!");
});

app.post("/pair", async (req, res) => {
  try {
    if (!PAIR_TOKEN ||
        req.headers["x-pair-token"] !== PAIR_TOKEN) {
      return res.status(401).json({
        error: "Unauthorized"
      });
    }

    const number = String(req.body.number || "")
      .replace(/\D/g, "");

    if (number.length < 10 || number.length > 15) {
      return res.status(400).json({
        error: "Invalid number"
      });
    }

    if (!sock && !starting) {
      await startBot();
    }

    let attempts = 0;
    while (!sock && attempts < 20) {
      await new Promise(resolve => setTimeout(resolve, 500));
      attempts++;
    }

    if (!sock || sock.user) {
      return res.status(503).json({
        error: "Bot unavailable or already connected"
      });
    }

    const code = await sock.requestPairingCode(number);

    res.json({
      success: true,
      code,
      message: "POWER AVI Pairing Code Generated"
    });

  } catch (err) {
    console.log("PAIR ERROR:", err);
    res.status(500).json({
      error: "Pairing failed"
    });
  }
});

app.listen(PORT, () => {
  console.log("POWER AVI running on port " + PORT);
  startBot();
});
