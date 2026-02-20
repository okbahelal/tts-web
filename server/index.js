const express = require("express");
const cors = require("cors");
const gTTS = require("gtts");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// Generate MP3 from text
app.post("/api/tts", (req, res) => {
  const { text, lang = "en" } = req.body || {};

  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return res.status(400).json({ error: "Text is required." });
  }

  // gTTS languages: 'en', 'en-us', 'en-uk', 'ar', ...
  const tts = new gTTS(text, lang);

  res.setHeader("Content-Type", "audio/mpeg");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="tts-${Date.now()}.mp3"`
  );

  tts.stream().pipe(res);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
