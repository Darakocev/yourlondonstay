#!/usr/bin/env python3
"""Build runtime dictionaries for texts written by JavaScript (main page + 3D tour).

Source: i18n/js/en.json (ids -> English: "page", "patterns" [regex, English template], "tour")
        i18n/js/<lang>.json (id -> translation)
Output: i18n/ui/<lang>.json   (loaded by js/dom-i18n.js on /<lang>/)
        3d-tour/i18n/<lang>.js (loaded by the 3D tour)
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = os.path.join(ROOT, "i18n", "js")
en = json.load(open(os.path.join(J, "en.json"), encoding="utf-8"))
os.makedirs(os.path.join(ROOT, "i18n", "ui"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "3d-tour", "i18n"), exist_ok=True)
for f in sorted(os.listdir(J)):
    lang = f[:-5]
    if lang == "en" or not f.endswith(".json"):
        continue
    tr = json.load(open(os.path.join(J, f), encoding="utf-8"))
    x = {v: tr[k] for k, v in en["page"].items() if tr.get(k)}
    p = [[rx, tr[k]] for k, (rx, _) in en["patterns"].items() if tr.get(k)]
    p.append([r"^(\d+) / (\d+)  ·  (.+)$", "{1} / {2}  ·  {t3}"])  # gallery caption, same in every language
    t = {v: tr[k] for k, v in en["tour"].items() if tr.get(k)}
    miss = [k for k in list(en["page"]) + list(en["patterns"]) + list(en["tour"]) if not tr.get(k)]
    json.dump({"x": x, "p": p}, open(os.path.join(ROOT, "i18n", "ui", lang + ".json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(ROOT, "3d-tour", "i18n", lang + ".js"), "w", encoding="utf-8").write("window.TOUR_T=" + json.dumps(t, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(lang, "missing", miss)
