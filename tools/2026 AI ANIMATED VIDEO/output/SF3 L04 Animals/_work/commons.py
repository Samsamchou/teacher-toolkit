"""Download Wikimedia Commons files (thumb ≤1600 px for images) and record license/author.

usage: python commons.py <animal> "File:Title 1.jpg" ["File:Title 2.jpg" ...]
saves ../assets/photos/<animal>/<n>.<ext>, appends to ../assets/photos/sources.json
"""
import json, re, sys, time, pathlib, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent / "assets" / "photos"
UA = "teacher-toolkit-hand-shadow/1.0 (educational script)"
API = "https://commons.wikimedia.org/w/api.php"


def get(url, tries=6):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(4 * (i + 1))
                continue
            raise
    raise RuntimeError("429 too many times: " + url)


def info(title, width=1600):
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "titles": title, "prop": "imageinfo",
        "iiprop": "url|extmetadata|size|mime", "iiurlwidth": width,
        "iiextmetadatafilter": "LicenseShortName|Artist|LicenseUrl|Credit"})
    d = json.loads(get(API + "?" + q))
    p = next(iter(d["query"]["pages"].values()))
    return p["imageinfo"][0]


def main(animal, titles):
    out = ROOT / animal
    out.mkdir(parents=True, exist_ok=True)
    src_file = ROOT / "sources.json"
    sources = json.loads(src_file.read_text(encoding="utf-8")) if src_file.exists() else []
    for t in titles:
        ii = info(t)
        m = ii.get("extmetadata", {})
        is_img = ii.get("mime", "").startswith("image/")
        url = ii.get("thumburl") if is_img and ii.get("thumburl") else ii["url"]
        ext = pathlib.Path(urllib.parse.urlparse(url).path).suffix.lower() or ".bin"
        n = len(list(out.glob("*"))) + 1
        dst = out / f"{animal}_{n:02d}{ext}"
        dst.write_bytes(get(url))
        rec = {
            "animal": animal, "file": str(dst.relative_to(ROOT)).replace("\\", "/"), "title": t,
            "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(t.replace(" ", "_")),
            "license": m.get("LicenseShortName", {}).get("value", ""),
            "license_url": m.get("LicenseUrl", {}).get("value", ""),
            "author": re.sub(r"<[^>]+>", "", m.get("Artist", {}).get("value", "")).strip(),
            "checked": time.strftime("%Y-%m-%d"),
        }
        sources = [s for s in sources if s["title"] != t] + [rec]
        print(dst.name, "|", rec["license"], "|", rec["author"][:40])
        time.sleep(2)
    src_file.write_text(json.dumps(sources, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
