#!/usr/bin/env python3
"""Compare the website's blocked nights with the Airbnb calendar (iCal).

  python3 scripts/sync_airbnb.py           -> report only (changes nothing)
  python3 scripts/sync_airbnb.py --apply   -> write the Airbnb dates into the site

Writes the same "blocked" list into js/site-3.js (calendar on the page) and
netlify/lib/pricing.mjs (card/crypto checkout check). A night is blocked on the
site when Airbnb shows it as Reserved or Not available. The site's last bookable
date (CFG.lastDate) is not changed.
"""
import datetime as dt, json, re, sys, urllib.request
from pathlib import Path

ICAL = "https://www.airbnb.co.uk/calendar/ical/1245107111113572905.ics?t=aeed2ef9797e415f9f8c1f089d0cbbfe"
ROOT = Path(__file__).resolve().parent.parent
FILES = [ROOT / "js/site-3.js", ROOT / "netlify/lib/pricing.mjs"]
D = dt.date
day = dt.timedelta(days=1)


def ranges_to_nights(ranges):
    out = set()
    for a, b in ranges:
        t, e = D.fromisoformat(a), D.fromisoformat(b)
        while t < e:
            out.add(t); t += day
    return out


def nights_to_ranges(nights):
    out, s = [], sorted(nights)
    for n in s:
        if out and out[-1][1] == n:
            out[-1][1] = n + day
        else:
            out.append([n, n + day])
    return [[a.isoformat(), b.isoformat()] for a, b in out]


def airbnb_busy():
    req = urllib.request.Request(ICAL, headers={"User-Agent": "Mozilla/5.0"})
    txt = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "ignore")
    if "BEGIN:VCALENDAR" not in txt:
        raise SystemExit("Airbnb iCal did not return a calendar")
    busy, events = set(), []
    for ev in txt.split("BEGIN:VEVENT")[1:]:
        s = re.search(r"DTSTART;VALUE=DATE:(\d{8})", ev); e = re.search(r"DTEND;VALUE=DATE:(\d{8})", ev)
        if not (s and e):
            continue
        a, b = (dt.datetime.strptime(x.group(1), "%Y%m%d").date() for x in (s, e))
        summ = (re.search(r"SUMMARY:(.*)", ev) or [None, ""])[1].strip()
        events.append((a.isoformat(), b.isoformat(), summ))
        t = a
        while t < b:
            busy.add(t); t += day
    return busy, sorted(events)


def main():
    src = FILES[0].read_text()
    cur = json.loads(re.search(r"blocked:(\[\[.*?\]\])", src).group(1))
    last = D.fromisoformat(re.search(r'lastDate:"(\d{4}-\d{2}-\d{2})"', src).group(1))
    first = D.fromisoformat(cur[0][0])
    today = D.today()
    busy, events = airbnb_busy()

    old = ranges_to_nights(cur)
    window = set(); t = first
    while t <= last:
        window.add(t); t += day
    # past nights: keep as they are; future nights: copy Airbnb exactly
    new = {n for n in old if n < today} | {n for n in window if n >= today and n in busy}

    opened = sorted(n for n in old - new if n >= today)
    closed = sorted(n for n in new - old if n >= today)
    blocked = nights_to_ranges(new)
    report = {
        "in_sync": not opened and not closed,
        "newly_blocked_on_site": [n.isoformat() for n in closed],
        "newly_opened_on_site": [n.isoformat() for n in opened],
        "airbnb_events": events,
        "blocked": blocked,
    }
    print(json.dumps(report, indent=1))
    if "--apply" in sys.argv and not report["in_sync"]:
        line = json.dumps(blocked, separators=(",", ":"))
        for f in FILES:
            s = f.read_text()
            s2 = re.sub(r"blocked:\s*\[\[.*?\]\]", "blocked: " + line if f.suffix == ".mjs" else "blocked:" + line, s, count=1)
            f.write_text(s2)
        print("APPLIED")


if __name__ == "__main__":
    main()
