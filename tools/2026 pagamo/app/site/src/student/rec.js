// 麥克風錄音：開始、停止、音量。錄音只留在這台電腦的記憶體，送出評分後就丟掉。
const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
const QUIET = 0.02; // 整段都比這個小聲，就當作麥克風沒有聲音
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder && TYPES.some((t) => MediaRecorder.isTypeSupported(t)));

export function createRec() {
  let stream = null, mr = null, ctx = null, an = null, buf = null, peak = 0, parts = [], watch = 0, ticket = 0;
  const release = () => { clearInterval(watch); stream?.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => {}); stream = ctx = an = null; };
  const level = () => { if (!an) return 0; an.getFloatTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v)); peak = Math.max(peak, m); return Math.min(1, m * 2.2); };
  return {
    level,
    async start() {
      const my = ++ticket; release(); peak = 0; parts = [];
      const s = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (my !== ticket) { s.getTracks().forEach((t) => t.stop()); throw new Error("cancelled"); } // 等允許的時候，學生已經離開這一題
      stream = s; ctx = new AudioContext(); an = ctx.createAnalyser(); an.fftSize = 1024; buf = new Float32Array(an.fftSize); ctx.createMediaStreamSource(s).connect(an);
      watch = setInterval(level, 60);
      mr = new MediaRecorder(s, { mimeType: TYPES.find((t) => MediaRecorder.isTypeSupported(t)), audioBitsPerSecond: 48000 });
      mr.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      mr.start();
    },
    async stop() {
      if (!mr || mr.state === "inactive") return null;
      const m = mr; await new Promise((ok) => { m.onstop = ok; m.stop(); }); release(); mr = null;
      const blob = new Blob(parts, { type: m.mimeType });
      return peak < QUIET || blob.size < 600 ? null : { url: URL.createObjectURL(blob), blob, mime: m.mimeType.replace(/\s/g, ""), opId: crypto.randomUUID() };
    },
    cancel() { ticket++; if (mr && mr.state !== "inactive") { mr.onstop = null; mr.stop(); } mr = null; release(); },
  };
}
export const toBase64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
