
const express = require("express");
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const app = express();
app.use(express.json());

let sock;
let pairingCode = "";

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState("auth_info");

  sock = makeWASocket({
    auth: state,
    printQRInTerminal: false
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection } = update;

    if (connection === "open") {
      console.log("POWER AVI Connected!");
    }

    if (connection === "close") {
      console.log("WhatsApp disconnected");
    }
  });
}

app.get("/", (req, res) => {
  res.send("POWER AVI Backend Running!");
});

app.post("/pair", async (req, res) => {
  try {
    const number = String(req.body.number || "")
      .replace(/\D/g, "");

    if (!number) {
      return res.status(400).json({
        error: "Enter WhatsApp number"
      });
    }

    if (!sock || sock.authState?.creds?.registered) {
      return res.status(400).json({
        error: "Pairing unavailable"
      });
    }

    pairingCode = await sock.requestPairingCode(number);

    res.json({ pairingCode });
  } catch (error) {
    res.status(500).json({
      error: "Pairing code failed"
    });
  }
});

startBot().catch(console.error);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("POWER AVI running on port " + PORT);
});
