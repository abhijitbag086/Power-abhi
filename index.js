const express = require("express");
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const app = express();
app.use(express.json());

let sock = null;
let authState = null;
let starting = false;

async function startBot() {
  if (starting) return;
  starting = true;

  try {
    const { state, saveCreds } =
      await useMultiFileAuthState("auth_info");

    authState = state;

    sock = makeWASocket({
      auth: state,
      printQRInTerminal: false
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", (update) => {
      const { connection, lastDisconnect } = update;

      if (connection === "open") {
        console.log("POWER AVI Connected!");
      }

      if (connection === "close") {
        console.log("WhatsApp disconnected");
        sock = null;
        starting = false;

        const code =
          lastDisconnect?.error?.output?.statusCode;

        if (code !== DisconnectReason.loggedOut) {
          setTimeout(() => startBot(), 5000);
        }
      }
    });

  } catch (error) {
    console.error(error);
    starting = false;
  }
}

app.get("/", (req, res) => {
  res.send("POWER AVI Backend Running!");
});

app.post("/pair", async (req, res) => {
  try {
    if (!process.env.PAIR_TOKEN ||
        req.headers["x-pair-token"] !== process.env.PAIR_TOKEN) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const number = String(req.body.number || "")
      .replace(/\D/g, "");

    if (!/^\d{8,15}$/.test(number)) {
      return res.status(400).json({ error: "Invalid number" });
    }

    if (!sock || !authState) {
      return res.status(503).json({ error: "Bot not ready" });
    }

    if (authState.creds.registered) {
      return res.status(400).json({ error: "Already connected" });
    }

    const pairingCode =
      await sock.requestPairingCode(number);

    res.json({ pairingCode });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Pairing failed" });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("POWER AVI running on port " + PORT);
  startBot();
});

 === "menu") {
  reply = `
╭━━━〔 👑 POWER AVI 👑 〕━━━╮
┃
┃  🩷 𝐖𝐄𝐋𝐂𝐎𝐌𝐄 𝐓𝐎 𝐏𝐎𝐖𝐄𝐑 𝐀𝐕𝐈
┃
┃  🤖 𝐁𝐎𝐓 𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒
┃
┃  🩷 menu  ➜ Show Menu
┃  ⚡ ping  ➜ Check Speed
┃  ✅ alive ➜ Bot Status
┃  👑 owner ➜ Owner Details
┃
┃  ━━━━━━━━━━━━━━━━━━━
┃
┃  👑 𝐎𝐖𝐍𝐄𝐑 : 𝐏𝐎𝐖𝐄𝐑 𝐀𝐕𝐈
┃  💗 𝐓𝐇𝐀𝐍𝐊𝐒 𝐅𝐎𝐑 𝐔𝐒𝐈𝐍𝐆
┃
╰━━━━━━━━━━━━━━━━━━━━╯
  `;
}
