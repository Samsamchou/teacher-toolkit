// 喇叭測試音與麥克風錄音。錄音只留在記憶體，離開頁面就消失。
let ctx = null;
async function audio() {
  ctx ??= new AudioContext();
  if (ctx.state !== "running") await ctx.resume();
  return ctx;
}
/** 播三個音：Do Mi Sol */
export async function playTone() {
  const a = await audio(), t0 = a.currentTime + 0.05;
  [523.25, 659.25, 783.99].forEach((f, i) => {
    const o = a.createOscillator(), g = a.createGain(), t = t0 + i * 0.45;
    o.type = "triangle"; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.45, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.44);
  });
  await new Promise((r) => setTimeout(r, 1500));
}

export const MIC_ERRORS = {
  NotAllowedError: ["麥克風被擋住了", "請按網址列左邊的圖示，把「麥克風」改成「允許」，再按「再試一次」。如果還是不行，請到 Windows「設定 → 隱私權 → 麥克風」打開。"],
  NotFoundError: ["找不到麥克風", "請確認耳機麥克風的插頭插對孔（粉紅色，或有麥克風圖案），或換一支耳機，再按「再試一次」。"],
  NotReadableError: ["麥克風被別的程式用走了", "請關掉其他會用到麥克風的程式或分頁，再按「再試一次」。"],
};
MIC_ERRORS.OverconstrainedError = MIC_ERRORS.NotFoundError;
MIC_ERRORS.SecurityError = MIC_ERRORS.NotAllowedError;

/** 打開麥克風 → {label, devices, level():0..1, peak(), record(ms,onTick), stop()} */
export async function openMic(deviceId) {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("no api"), { name: "SecurityError" });
  const stream = await navigator.mediaDevices.getUserMedia({ audio: deviceId ? { deviceId: { exact: deviceId } } : true });
  const a = await audio(), src = a.createMediaStreamSource(stream), an = a.createAnalyser();
  an.fftSize = 1024; src.connect(an);
  const buf = new Float32Array(an.fftSize), track = stream.getAudioTracks()[0];
  const level = () => {
    an.getFloatTimeDomainData(buf);
    const rms = Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length);
    return Math.max(0, Math.min(1, (20 * Math.log10(rms + 1e-7) + 60) / 50)); // −60…−10 dB → 0…1
  };
  const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput" && !["default", "communications"].includes(d.deviceId));
  return {
    label: track.label || "麥克風", deviceId: track.getSettings().deviceId, devices, level,
    async record(ms, onTick) {
      const rec = new MediaRecorder(stream), parts = [];
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      const ended = new Promise((r) => { rec.onstop = r; });
      const t0 = performance.now(); let peak = 0;
      rec.start();
      await new Promise((r) => {
        const id = setInterval(() => {
          const t = performance.now() - t0; peak = Math.max(peak, level()); onTick?.(t);
          if (t >= ms) { clearInterval(id); r(); }
        }, 50);
      });
      rec.stop(); await ended;
      return { blob: new Blob(parts, { type: rec.mimeType }), peak };
    },
    stop() { stream.getTracks().forEach((t) => t.stop()); src.disconnect(); },
  };
}
