#!/usr/bin/env python3
"""PreToolUse (Bash): blokuje pkill/killall i wymuszony push na main; pyta przed testami z myszą i wzorcami wyglądu.
Sprawdzenie: python3 ~/.claude/hooks/blokada.py --test
shortcut: rozpoznaje polecenia wzorcami, nie pełnym parserem powłoki; chroni przed pomyłką, nie przed obejściem."""
import json, re, shlex, subprocess, sys

ZABIJANIE = re.compile(r"""(?:^|[;&|(`\n{]|\bsudo\s|\bxargs\s|\b(?:then|do|else)\s|-c\s*["'])\s*(?:/usr/bin/)?(?:pkill|killall)\b""")


# treść zapisywana do pliku lub opisu (cat <<'X' ... X) to tekst, nie polecenie
TEKST = re.compile(r"""(^|[;&|({\n])(\s*(?:cat|tee|git|gh)\b[^\n]*<<-?\s*(['"])(\w+)\3[^\n]*)\n.*?\n\s*\4(?=\s|\)|$)""", re.S)


def galaz(katalog):
    try:
        return subprocess.run(["git", "-C", katalog, "branch", "--show-current"],
                              capture_output=True, text=True, timeout=5).stdout.strip()
    except (OSError, subprocess.TimeoutExpired):
        return ""


def wymuszony_push_na_main(czesc, cwd, galaz=galaz):
    try:
        s = shlex.split(czesc)
    except ValueError:
        s = czesc.split()
    if "git" not in s or "push" not in s[s.index("git"):]:
        return False
    g = s.index("git")
    p = s.index("push", g)
    opcje, args = s[g + 1:p], s[p + 1:]
    if "-C" in opcje[:-1]:
        cwd = opcje[opcje.index("-C") + 1]
    refy = [a for a in args if not a.startswith("-")][1:]
    sila = any(a.startswith("--force") or a == "--mirror" or re.fullmatch(r"-[a-zA-Z]*f[a-zA-Z]*", a) for a in args)
    if not sila and not any(r.startswith("+") for r in refy):
        return False
    if "--all" in args or "--mirror" in args:
        return True
    cele = [r.lstrip("+").split(":")[-1].replace("refs/heads/", "") for r in refy] or ["HEAD"]
    return any((galaz(cwd) if c == "HEAD" else c) in ("main", "master") for c in cele)


def ocen(polecenie, cwd=".", galaz=galaz):
    p = TEKST.sub(r"\1\2", polecenie.replace("\\\n", " "))
    if ZABIJANIE.search(p):
        return "deny", ("pkill i killall są zablokowane: 27.12.2026 zamknęły Chrome i Dockera. "
                        "Użyj TaskStop albo kill <PID> po sprawdzeniu ps -p <PID>.")
    for c in re.split(r"&&|\|\||[;|\n]", p):
        if wymuszony_push_na_main(c, cwd, galaz):
            return "deny", "Wymuszony push na main jest zablokowany: kasuje historię. Zrób nowy commit albo gałąź i PR."
        if re.search(r"\bxcodebuild\b", c) and re.search(r"\stest(-without-building)?(\s|$)", c) and "Simulator" not in c:
            tylko = re.findall(r"-only-testing:(\S+)", c)
            bez_ui = (tylko and not any("UITests" in t for t in tylko)) or re.search(r"-skip-testing:\S*UITests", c)
            if not bez_ui:
                return "ask", "Te testy przejmują mysz i klawiaturę (mogą też prosić o Touch ID). Pozwól tylko, jeśli odchodzisz od Maca."
        if re.search(r"--update-snapshots|\bplaywright\b.*\s-u(\s|$)|wzorce:zatwierdz|zatwierdz-wzorce", c) \
                and not re.match(r"\s*(git|grep|rg|cat|echo|sed|ls)\b", c):
            return "ask", "To zatwierdza nowy wygląd jako wzorzec. Pozwól tylko, jeśli widziałeś prawdziwe zrzuty."
    return None, ""


def test():
    na = lambda nazwa: (lambda _: nazwa)
    przypadki = [
        ("pkill -f vite", "x", "deny"), ("sleep 1; killall node", "x", "deny"), ("ps | xargs pkill", "x", "deny"),
        ("bash -c 'pkill node'", "x", "deny"), ("grep -rn pkill docs", "x", None), ("git commit -m 'bez pkill'", "x", None),
        ("kill 123", "x", None),
        ("cat > a.md <<'E'\nNigdy `pkill` ani (killall)\nE\nls", "x", None),
        ("cat > a <<'E'\ntekst\nE\npkill node", "x", "deny"), ("bash <<'E'\npkill node\nE", "x", "deny"),
        ("git commit -m \"$(cat <<'E'\npkill w opisie\nE\n)\"", "x", None),
        ("git push --force origin main", "x", "deny"), ("git push -f", "main", "deny"), ("git push -f", "e1", None),
        ("git push origin +main", "x", "deny"), ("git push -f origin HEAD:main", "x", "deny"),
        ("git push --force-with-lease origin e1", "main", None), ("git push -u origin main", "main", None),
        ("git -C /tmp push --force", "main", "deny"), ("npm test && git push --force origin main", "x", "deny"),
        ("xcodebuild -scheme Budzet \\\n -destination 'platform=macOS' test", "x", "ask"),
        ("xcodebuild -scheme Budzet test -only-testing:BudzetTests", "x", None),
        ("xcodebuild -scheme Budzet test -only-testing:BudzetUITests", "x", "ask"),
        ("xcodebuild -scheme Budzet build", "x", None),
        ("npx playwright test wyglad --update-snapshots", "x", "ask"), ("npm run wzorce:zatwierdz", "x", "ask"),
        ("grep wzorce:zatwierdz package.json", "x", None), ("npx playwright test", "x", None),
    ]
    zle = [(p, g, oczek, ocen(p, ".", na(g))[0]) for p, g, oczek in przypadki if ocen(p, ".", na(g))[0] != oczek]
    print("BŁĘDY:" if zle else f"OK: {len(przypadki)} przypadków", *zle, sep="\n" if zle else " ")
    sys.exit(bool(zle))


if __name__ == "__main__":
    if "--test" in sys.argv:
        test()
    d = json.load(sys.stdin)
    decyzja, powod = ocen(d.get("tool_input", {}).get("command", ""), d.get("cwd", "."))
    if decyzja:
        print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": decyzja,
                                                 "permissionDecisionReason": powod}}, ensure_ascii=False))
