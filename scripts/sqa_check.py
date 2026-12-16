#!/usr/bin/env python3
"""Zephyr Triple SQA checks for pianomanuel.com. Stdlib only, no secrets.
Modes: smoke | regression | go-live  (ZC-1 / ZC-2 / ZC-3)
Exit 0 = pass, 1 = fail, 2 = usage/config error.
Never prints gate.js body, hashes, or any credential-shaped value.
"""
import argparse, json, re, subprocess, sys, tempfile, urllib.request, urllib.error
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse, urldefrag

UA = {"User-Agent": "pianomanuel-sqa-ci/1.0 (+github-actions)"}

def fetch(url, timeout=20):
    req = urllib.request.Request(url, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read(2_000_000), r.geturl()
    except urllib.error.HTTPError as e:
        return e.code, e.read(200_000) if e.fp else b"", url
    except Exception as e:  # DNS/TLS/timeout
        return 0, str(e).encode(), url

class Links(HTMLParser):
    def __init__(self): super().__init__(); self.refs=[]
    def handle_starttag(self, tag, attrs):
        for k,v in attrs:
            if k in ("href","src") and v: self.refs.append(v.strip())

def check_links(cfg, max_pages):
    base = cfg["base_url"].rstrip("/") + "/"
    host = urlparse(base).netloc
    seen, queue, broken, external = set(), list(cfg["seed_paths"]), [], set()
    pages = 0
    while queue and pages < max_pages:
        path = queue.pop(0)
        url = urldefrag(urljoin(base, path))[0]
        if url in seen or urlparse(url).netloc != host: continue
        seen.add(url); pages += 1
        status, body, _ = fetch(url)
        if status != 200:
            broken.append({"url": url, "status": status}); continue
        if url.endswith((".html","/")) or "." not in urlparse(url).path.rsplit("/",1)[-1]:
            p = Links()
            try: p.feed(body.decode("utf-8","ignore"))
            except Exception: pass
            for ref in p.refs:
                if ref.startswith(("mailto:","tel:","javascript:","data:","#")): continue
                absu = urldefrag(urljoin(url, ref))[0]
                if urlparse(absu).netloc == host:
                    if absu not in seen: queue.append(absu)
                else: external.add(absu)
    # verify every discovered internal URL once (assets included)
    checked = []
    for url in sorted(seen):
        checked.append(url)
    return {"pages_crawled": pages, "internal_urls_seen": len(seen),
            "external_urls_seen": len(external), "broken": broken,
            "pass": not broken}

def check_gate_private(cfg):
    base = cfg["base_url"].rstrip("/")
    results, ok = [], True
    for path in cfg["private_paths_expect_404"]:
        status, _, _ = fetch(base + path)
        good = status == 404
        ok &= good
        results.append({"path": path, "status": status, "expect": 404, "pass": good})
    # Gate must be present AND public pages must reference it (prevention rule:
    # publish requires BOTH private-absent AND public-gated).
    gate_status, gate_body, _ = fetch(base + cfg["gate_script_path"])
    gate_present = gate_status == 200 and len(gate_body) > 200
    # marker booleans only — body/hash never emitted
    text = gate_body.decode("utf-8","ignore").lower()
    markers = {m: (m in text) for m in cfg.get("gate_markers", [])}
    refs = {}
    for path in cfg["gated_pages"]:
        s, b, _ = fetch(base + path)
        refs[path] = {"status": s, "references_gate": b"gate.js" in b}
        ok &= (s == 200 and refs[path]["references_gate"])
    ok &= gate_present
    return {"private_404": results, "gate_status": gate_status,
            "gate_bytes": len(gate_body), "gate_markers_present": markers,
            "gated_pages": refs, "pass": bool(ok)}

def check_js(cfg):
    base = cfg["base_url"].rstrip("/") + "/"
    host = urlparse(base).netloc
    scripts = set()
    for path in cfg["seed_paths"]:
        s, b, _ = fetch(urljoin(base, path.lstrip("/")))
        if s != 200: continue
        p = Links(); p.feed(b.decode("utf-8","ignore"))
        for ref in p.refs:
            absu = urldefrag(urljoin(base, ref))[0]
            if urlparse(absu).netloc == host and urlparse(absu).path.endswith(".js"):
                scripts.add(absu)
    results, ok = [], True
    for url in sorted(scripts):
        s, b, _ = fetch(url)
        if s != 200:
            results.append({"url": url, "status": s, "syntax": "not-fetched"}); ok = False; continue
        with tempfile.NamedTemporaryFile("wb", suffix=".js", delete=False) as f:
            f.write(b); tmp = f.name
        try:
            r = subprocess.run(["node","--check",tmp], capture_output=True, text=True, timeout=30)
            good = r.returncode == 0
            # first error line only; strip temp path
            err = (r.stderr.strip().splitlines() or [""])[0].replace(tmp, url) if not good else ""
        except FileNotFoundError:
            good, err = False, "node not found on runner"
        finally:
            Path(tmp).unlink(missing_ok=True)
        ok &= good
        results.append({"url": url, "status": s, "bytes": len(b),
                        "syntax": "ok" if good else "FAIL", "error": err})
    return {"scripts": results, "pass": bool(ok and results)}

TRIFECTA = {
    "jira": re.compile(r"\b(?:USS|SQA|PMC|KAN)-\d+\b"),
    "confluence": re.compile(r"https://[a-z0-9-]+\.atlassian\.net/wiki/\S+", re.I),
    "github": re.compile(r"https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+(?:/\S*)?"),
}
def check_trifecta(paths, strict):
    files, failures = [], []
    for root in paths:
        rp = Path(root)
        cand = [rp] if rp.is_file() else sorted(rp.rglob("*.md")) if rp.exists() else []
        for f in cand:
            if "templates" in f.parts: continue
            text = f.read_text("utf-8","ignore")
            # only lint docs that claim to be release/work records
            if not re.search(r"^trifecta:\s*required\s*$", text, re.M): continue
            missing = [k for k,rx in TRIFECTA.items() if not rx.search(text)]
            files.append({"file": str(f), "missing": missing})
            if missing: failures.append(str(f))
    return {"linted": files, "failures": failures,
            "pass": (not failures) if strict else True,
            "strict": strict,
            "note": "Docs opt in with 'trifecta: required'; each must carry Jira key + Confluence URL + GitHub URL."}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["smoke","regression","go-live"], default="smoke")
    ap.add_argument("--config", default=str(Path(__file__).parent.parent/"config"/"sqa.json"))
    ap.add_argument("--trifecta-path", action="append", default=[])
    ap.add_argument("--out", default="")
    a = ap.parse_args()
    cfg = json.loads(Path(a.config).read_text())
    limits = {"smoke": 12, "regression": 60, "go-live": 120}
    report = {"mode": a.mode, "base_url": cfg["base_url"], "checks": {}}
    report["checks"]["gate_private404"] = check_gate_private(cfg)          # all cycles
    report["checks"]["js_syntax"] = check_js(cfg)                            # all cycles
    report["checks"]["links"] = check_links(cfg, limits[a.mode])             # depth by cycle
    if a.mode in ("regression","go-live"):
        report["checks"]["trifecta"] = check_trifecta(
            a.trifecta_path or cfg.get("trifecta_paths",["."]), strict=(a.mode=="go-live"))
    report["pass"] = all(c.get("pass") for c in report["checks"].values())
    out = json.dumps(report, indent=2)
    if a.out: Path(a.out).write_text(out+"\n")
    print(out)
    print(f"\n{'PASS' if report['pass'] else 'FAIL'} mode={a.mode}", file=sys.stderr)
    return 0 if report["pass"] else 1

if __name__ == "__main__":
    sys.exit(main())
