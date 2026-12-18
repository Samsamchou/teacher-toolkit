// 社會課語音繪本閱讀器：封面 → 故事頁 → 關鍵字複習 → 思考題
// 規則：每頁聽完一次才能往下翻（聽過的頁可以自由翻）；勾「自動播放」會自己翻頁。
(() => {
  const $ = id => document.getElementById(id);
  const bookId = new URLSearchParams(location.search).get("book") || "friends";
  const base = `books/${bookId}/`;
  const audio = $("audio");
  const WHO = { n: ["旁白", "📖"], yu: ["小宇", ""], cap: ["臺灣隊長", ""] };
  let book, pages = [], cur = 0, started = false;
  const heard = new Set();

  const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const segHTML = (s, i) => `
    <div class="seg ${s.who}" data-i="${i}">
      <div class="who ${s.who}"><div class="av">${WHO[s.who][1]}</div>${WHO[s.who][0]}</div>
      <div class="line">${esc(s.text)}</div>
    </div>`;

  async function init() {
    book = await fetch(base + "book.json").then(r => r.json());
    document.title = book.title + "｜語音繪本";
    $("bookTitle").textContent = book.title;
    pages = [{ type: "cover" }, ...book.pages.map(p => ({ type: "page", p })), { type: "review" }, { type: "think" }];
    $("autoplay").checked = localStorage.getItem("sb-auto") === "1";
    $("autoplay").onchange = e => {
      localStorage.setItem("sb-auto", e.target.checked ? "1" : "0");
      if (e.target.checked && audio.paused && heard.has(cur)) go(cur + 1);
    };
    $("prev").onclick = () => go(cur - 1);
    $("next").onclick = () => go(cur + 1);
    $("play").onclick = togglePlay;
    document.addEventListener("keydown", e => {
      if (e.key === "ArrowRight" && !$("next").disabled) go(cur + 1);
      if (e.key === "ArrowLeft") go(cur - 1);
      if (e.key === " ") { e.preventDefault(); togglePlay(); }
    });
    audio.addEventListener("timeupdate", highlight);
    audio.addEventListener("play", syncBtn);
    audio.addEventListener("pause", syncBtn);
    audio.addEventListener("ended", onEnded);
    // reader.html?book=bike#3 直接開第 3 頁（老師上課用）
    const start = parseInt(location.hash.slice(1), 10);
    show(start > 0 && start < pages.length ? start : 0, false);
  }

  function info(i) {
    const pg = pages[i];
    if (pg.type === "cover") return { audio: book.cover.audio, times: book.cover.times };
    if (pg.type === "page") return { audio: pg.p.audio, times: pg.p.times };
    if (pg.type === "review") return book.review_audio || {};
    return { audio: book.think.audio, times: book.think.times };
  }

  function go(i) {
    if (i < 0 || i >= pages.length) return;
    show(i, true);
  }

  function show(i, play) {
    cur = i;
    const pg = pages[i];
    const stage = $("stage"), words = $("words"), pic = $("pic"), img = $("img"), kw = $("kw");
    stage.classList.toggle("full", pg.type === "review" || pg.type === "think");
    kw.innerHTML = "";
    $("labels").innerHTML = "";
    pic.classList.remove("noimg");
    img.onerror = () => pic.classList.add("noimg");

    if (pg.type === "cover") {
      img.src = base + book.cover.img;
      words.innerHTML = `
        <div class="big-ico">📚</div>
        <h1 class="cover-title">${esc(book.title)}</h1>
        <p class="cover-sub">${esc(book.subtitle)}</p>
        <div class="tip">👉 按下方「▶ 播放」聽故事。<br>每一頁聽完，橘色的 ▶ 會亮起來，就可以翻下一頁。<br>勾右上角「自動播放」會自己翻頁。</div>`;
    } else if (pg.type === "page") {
      img.src = base + pg.p.img;
      words.innerHTML = pg.p.segs.map(segHTML).join("");
      kw.innerHTML = pg.p.kw.map(k => `<span>${esc(k)}</span>`).join("");
      $("labels").innerHTML = (pg.p.labels || []).map(l =>
        `<span class="${l.bg ? "bg" : ""}" style="left:${l.x}%;top:${l.y}%;--s:${l.s || 1};--r:${l.r || 0}deg">${esc(l.text)}</span>`).join("");
      [...kw.children].forEach((el, k) => setTimeout(() => el.classList.add("on"), 500 + k * 450));
    } else if (pg.type === "review") {
      words.innerHTML = `<div class="big-ico">🔑</div><h1 class="cover-title">重要名詞複習</h1>
        <div class="review">${book.review.map((r, k) =>
          `<div class="term seg" data-i="${k + 1}"><b>${esc(r.term)}</b><span>${esc(r.desc)}</span></div>`).join("")}</div>`;
    } else {
      words.innerHTML = `<div class="big-ico">🤔</div><h1 class="cover-title">想一想</h1>
        <p class="think-q seg" data-i="0">${esc(book.think.q)}</p>
        <button class="btn" id="hintBtn" style="align-self:center">💡 看提示</button>
        <p class="hint hide seg" data-i="1">${esc(book.think.hint)}</p>
        <a class="btn play" href="index.html" style="align-self:center">📚 回書櫃</a>`;
      $("hintBtn").onclick = showHint;
    }
    words.scrollTop = 0;

    // 預先載入下一頁的圖
    const nx = pages[i + 1];
    if (nx && nx.type === "page") new Image().src = base + nx.p.img;

    const a = info(i);
    audio.pause();
    if (a.audio) { audio.src = base + a.audio; audio.load(); }
    else audio.removeAttribute("src");
    $("count").textContent = pg.type === "page" ? `${pg.p.n} / ${book.pages.length}` :
      pg.type === "cover" ? "封面" : pg.type === "review" ? "複習" : "思考題";
    $("bar").style.width = `${(i / (pages.length - 1)) * 100}%`;
    syncNav();
    syncBtn();
    if (play && a.audio) audio.play().catch(() => {});
  }

  function showHint() {
    const h = document.querySelector(".hint");
    if (h) h.classList.remove("hide");
    const b = $("hintBtn");
    if (b) b.remove();
  }

  function togglePlay() {
    if (!audio.getAttribute("src")) return;
    if (audio.paused) {
      if (audio.ended || audio.currentTime >= audio.duration - 0.05) audio.currentTime = 0;
      audio.play().catch(() => {});
      started = true;
    } else audio.pause();
  }

  function syncBtn() {
    const b = $("play");
    if (!audio.paused) b.textContent = "⏸ 暫停";
    else if (heard.has(cur)) b.textContent = "🔁 再聽一次";
    else b.textContent = "▶ 播放";
    b.disabled = !audio.getAttribute("src");
  }

  function syncNav() {
    $("prev").disabled = cur === 0;
    const last = cur === pages.length - 1;
    const ok = heard.has(cur) || !info(cur).audio;
    $("next").disabled = last || !ok;
    $("next").classList.toggle("ready", ok && !last);
  }

  function highlight() {
    const t = info(cur).times || [];
    const now = audio.currentTime;
    let on = -1;
    t.forEach(([a, b], k) => { if (now >= a - 0.05 && now < b + 0.3) on = k; });
    document.querySelectorAll("#words .seg").forEach(el => {
      const hit = +el.dataset.i === on && !audio.paused;
      el.classList.toggle("now", hit);
      if (hit && el.classList.contains("hint")) showHint();
      if (hit && !el._seen) { el._seen = true; el.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    });
  }

  function onEnded() {
    heard.add(cur);
    document.querySelectorAll("#words .seg.now").forEach(el => el.classList.remove("now"));
    syncNav();
    syncBtn();
    if ($("autoplay").checked && cur < pages.length - 1) setTimeout(() => {
      if ($("autoplay").checked && audio.paused) go(cur + 1);
    }, 1400);
  }

  init();
})();
