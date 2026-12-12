// 本機試玩用的假語音服務：用 Windows 內建的英文語音唸，不連網路、不花錢。評分一律給 92 分（假的）。
import { execFile } from "node:child_process";
import { readFile, rm, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
const PS = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$g = if ($env:SAY_V -eq 'Puck') { 'Male' } else { 'Female' }; $s.SelectVoiceByHints($g, 'Adult', 0, [Globalization.CultureInfo]'en-US'); $s.Rate = -2
$s.SetOutputToWaveFile($env:SAY_F); $p = New-Object System.Speech.Synthesis.PromptBuilder; $p.AppendText($env:SAY_T); $p.AppendBreak([TimeSpan]::FromMilliseconds(900)); $p.AppendText($env:SAY_T); $s.Speak($p); $s.Dispose()`;
export async function speak({ text, voice }) {
  const dir = await mkdtemp(path.join(tmpdir(), "say-")), f = path.join(dir, "a.wav");
  try {
    await new Promise((ok, no) => execFile("powershell", ["-NoProfile", "-Command", PS], { windowsHide: true, env: { ...process.env, SAY_T: text, SAY_V: voice, SAY_F: f } }, (e) => (e ? no(e) : ok())));
    return await readFile(f);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
export async function judge({ sentence }) { await new Promise((r) => setTimeout(r, 900)); return { score: 92, heard: sentence }; }
