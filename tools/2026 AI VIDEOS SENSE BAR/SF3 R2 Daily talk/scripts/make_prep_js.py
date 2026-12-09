"""Write a Flow prep script for one shot (clear prompt -> add ingredients -> insert prompt text).

  python scripts/make_prep_js.py S03 <out_dir>    -> <out_dir>/prep_S03.js  (run with chrome-devtools evaluate_script sourcePath)
"""
import json, sys
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
P = json.loads((FILM / "flow_prompts.json").read_text(encoding="utf-8"))
ADD = (Path(sys.argv[2]) / "add_ingredients.js").read_text(encoding="utf-8")


def prompt(s):
    lead = (f"Use the {s['id']} image as the exact first frame, composition and setting. " if s["mode"] == "ingredients" else "")
    return f"{lead}{P['settings'][s['set']]} {s['action']} {P['tail']}"


shot = next(s for s in P["shots"] if s["id"] == sys.argv[1])
text = prompt(shot)
FRAME = '''async () => {
  // frames mode: put <id>.png into the 開始 slot
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const setVal = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const start = [...document.querySelectorAll('button')].find(b => b.innerText.trim() === '開始' || b.getAttribute('aria-label') === '開始');
  if (!start) return { err: 'no start slot (not in 影格 mode?)' };
  start.click(); await sleep(1500);
  const search = document.querySelector('input[aria-label="搜尋素材資源"], input[placeholder="搜尋素材資源"]');
  if (search) { setVal(search, window.__frame.replace('.png', '')); await sleep(1500); }
  let opt;
  for (let i = 0; i < 20 && !opt; i++) {
    opt = [...document.querySelectorAll('[role=option]')].find(o => o.innerText.split(String.fromCharCode(10)).map(x => x.trim()).includes(window.__frame));
    if (!opt) await sleep(400);
  }
  if (!opt) return { err: 'no frame option ' + window.__frame };
  opt.click(); await sleep(1200);
  const add = [...document.querySelectorAll('button')].find(b => b.innerText.trim() === '新增至提示詞');
  if (add) add.click();
  await sleep(1500);
  return { log: ['frame ' + window.__frame] };
}'''
js = f"""async () => {{
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const clear = [...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === '清除提示詞');
  if (clear) {{ clear.click(); await sleep(800); }}
  window.__ing = {json.dumps(shot["ing"])}; window.__expect = {len(shot["ing"])}; window.__sec = {shot["sec"]};
  window.__frame = {json.dumps(shot['id'] + '.png')};
  const addRes = await ({(ADD if shot['mode'] == 'ingredients' else FRAME).strip()})();
  if (addRes.err) return addRes;
  document.dispatchEvent(new KeyboardEvent('keydown', {{ key: 'Escape', bubbles: true }}));
  await sleep(500);
  const ed = document.querySelector('[contenteditable=true]');
  ed.focus();
  document.execCommand('selectAll', false, null);
  document.execCommand('insertText', false, {json.dumps(text)});
  await sleep(800);
  return {{ shot: {json.dumps(shot['id'])}, add: addRes.log, chars: ed.innerText.length, want: {len(text)} }};
}}
"""
out = Path(sys.argv[2]) / f"prep_{shot['id']}.js"
out.write_text(js, encoding="utf-8")
print(out, "| sec", shot["sec"], "| mode", shot["mode"], "| ing", shot["ing"], "| chars", len(text))
