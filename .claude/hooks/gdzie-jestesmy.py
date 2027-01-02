#!/usr/bin/env python3
"""SessionStart: krótki stan projektu dla Claude (start, wznowienie, /clear, streszczenie rozmowy)."""
import json, os, re, subprocess, sys


def run(*cmd, t=5):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=t, cwd=cwd)
        return r.stdout.strip() if r.returncode == 0 else ""
    except (OSError, subprocess.TimeoutExpired):
        return ""


try:
    cwd = json.load(sys.stdin).get("cwd") or os.getcwd()
except ValueError:
    cwd = os.getcwd()

root = run("git", "rev-parse", "--show-toplevel")
if not root or not os.path.exists(os.path.join(root, "CLAUDE.md")):
    sys.exit(0)

zmiany = run("git", "status", "--porcelain").splitlines()
print("Stan projektu (hook gdzie-jestesmy, odczytany teraz; ważniejszy niż streszczenie rozmowy):")
print(f"- Gałąź: {run('git', 'branch', '--show-current') or 'brak (detached)'}; niezapisane pliki: {len(zmiany)}")
print(f"- Ostatni commit: {run('git', 'log', '-1', '--format=%h %ad %s', '--date=short')}")
niewyslane = run("git", "log", "--oneline", "@{u}..")
if niewyslane:
    print(f"- Commity niewysłane na GitHub: {len(niewyslane.splitlines())}")
# tylko własne PR: w publicznych repo tytuł obcego PR to cudzy tekst
pr = run("gh", "pr", "list", "--author", "@me", "--json", "number,title", "--jq", '.[]|"#\\(.number) \\(.title)"', t=8)
if pr:
    print("- Otwarte PR: " + "; ".join(pr.splitlines()[:5]))
if os.path.exists(os.path.join(root, "HANDOFF.md")):
    print("- Jest HANDOFF.md: notatka o przerwanej pracy. Przeczytaj, gdy użytkownik wraca do pracy.")
try:
    with open(os.path.join(root, "POSTEP.md"), encoding="utf-8") as f:
        zadania = re.findall(r"^\s*- \[ \] (.+)$", f.read(), re.M)
    if zadania:
        print(f"- POSTEP.md, nieodhaczone: {len(zadania)}. Pierwsze: " + " | ".join(z[:140] for z in zadania[:3]))
except OSError:
    pass
