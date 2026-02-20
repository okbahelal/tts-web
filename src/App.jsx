import { useEffect, useMemo, useState } from "react";

const LANG_OPTIONS = [
  { label: "English (US)", value: "en-us" },
  { label: "English (UK)", value: "en-uk" },
  { label: "English", value: "en" },
  { label: "Arabic", value: "ar" },
];

export default function App() {
  const [text, setText] = useState("Type here to convert text to speech...");
  const [voices, setVoices] = useState([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [volume, setVolume] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [lang, setLang] = useState("en-us");
  const [isDownloading, setIsDownloading] = useState(false);

  // Load browser voices for in-browser playback
  useEffect(() => {
    const loadVoices = () => {
      const v = window.speechSynthesis?.getVoices?.() || [];
      setVoices(v);

      if (!voiceURI && v.length > 0) {
        // pick an English voice if available
        const en = v.find((x) => x.lang?.toLowerCase().startsWith("en"));
        setVoiceURI((en || v[0]).voiceURI);
      }
    };

    loadVoices();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
      return () => {
        window.speechSynthesis.onvoiceschanged = null;
      };
    }
  }, [voiceURI]);

  const selectedVoice = useMemo(
    () => voices.find((v) => v.voiceURI === voiceURI) || null,
    [voices, voiceURI]
  );

  const speak = () => {
    if (!("speechSynthesis" in window)) {
      alert("Your browser does not support SpeechSynthesis.");
      return;
    }
    const t = text.trim();
    if (!t) return;

    window.speechSynthesis.cancel();

    const utter = new SpeechSynthesisUtterance(t);
    utter.voice = selectedVoice;
    utter.rate = rate;
    utter.pitch = pitch;
    utter.volume = volume;

    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utter);
  };

  const pause = () => window.speechSynthesis.pause();
  const resume = () => window.speechSynthesis.resume();
  const stop = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  const downloadMp3 = async () => {
    const t = text.trim();
    if (!t) return;

    try {
      setIsDownloading(true);

      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: t, lang }),
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || "Failed to generate MP3.");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `tts-${Date.now()}.mp3`;
      document.body.appendChild(a);
      a.click();
      a.remove();

      URL.revokeObjectURL(url);
    } catch (e) {
      alert(`Download failed: ${e.message}`);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Text to Speech</h1>
        <p style={styles.sub}>
          Play in browser (SpeechSynthesis) or generate an MP3 (via backend).
        </p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={9}
          style={styles.textarea}
          placeholder="Type or paste text here..."
        />

        <div style={styles.grid}>
          <div>
            <label style={styles.label}>Browser Voice (for playback)</label>
            <select
              value={voiceURI}
              onChange={(e) => setVoiceURI(e.target.value)}
              style={styles.select}
            >
              {voices.length === 0 ? (
                <option>Loading voices...</option>
              ) : (
                voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} — {v.lang}
                  </option>
                ))
              )}
            </select>
          </div>

          <div style={styles.sliders}>
            <div>
              <label style={styles.label}>Rate: {rate.toFixed(1)}</label>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                style={styles.range}
              />
            </div>

            <div>
              <label style={styles.label}>Pitch: {pitch.toFixed(1)}</label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={pitch}
                onChange={(e) => setPitch(Number(e.target.value))}
                style={styles.range}
              />
            </div>

            <div>
              <label style={styles.label}>Volume: {volume.toFixed(1)}</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                style={styles.range}
              />
            </div>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <label style={styles.label}>MP3 Language (backend)</label>
          <select value={lang} onChange={(e) => setLang(e.target.value)} style={styles.select}>
            {LANG_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label} — {o.value}
              </option>
            ))}
          </select>
        </div>

        <div style={styles.actions}>
          <button onClick={speak} style={styles.btn}>
            ▶️ Play
          </button>
          <button onClick={pause} style={styles.btn} disabled={!isSpeaking}>
            ⏸️ Pause
          </button>
          <button onClick={resume} style={styles.btn}>
            ⏯️ Resume
          </button>
          <button onClick={stop} style={styles.btn2}>
            ⏹️ Stop
          </button>

          <div style={{ flex: 1 }} />

          <button onClick={downloadMp3} style={styles.btnPrimary} disabled={isDownloading}>
            {isDownloading ? "Generating..." : "⬇️ Download MP3"}
          </button>
        </div>

        <p style={styles.note}>
          Tip: For MP3 download, make sure the backend server is running on port 3001.
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: 16,
    fontFamily: "system-ui",
  },
  card: {
    width: "min(980px, 100%)",
    border: "1px solid #e5e5e5",
    borderRadius: 16,
    padding: 18,
  },
  title: { margin: 0, marginBottom: 6 },
  sub: { marginTop: 0, opacity: 0.8 },
  textarea: {
    width: "100%",
    padding: 12,
    fontSize: 16,
    borderRadius: 12,
    border: "1px solid #ccc",
    outline: "none",
    resize: "vertical",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 14,
    marginTop: 12,
  },
  label: { display: "block", marginBottom: 6, fontSize: 14, opacity: 0.9 },
  select: { width: "100%", padding: 10, borderRadius: 12 },
  sliders: { display: "grid", gap: 10 },
  range: { width: "100%" },
  actions: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
    marginTop: 16,
    alignItems: "center",
  },
  btn: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid #ccc",
    background: "white",
    cursor: "pointer",
  },
  btn2: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid #ccc",
    background: "#f3f3f3",
    cursor: "pointer",
  },
  btnPrimary: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid #222",
    background: "#222",
    color: "white",
    cursor: "pointer",
  },
  note: { marginTop: 10, opacity: 0.75, fontSize: 14 },
};


