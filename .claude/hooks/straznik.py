#!/usr/bin/env python3
"""PreToolUse (Bash): przed git commit i git push szuka kluczy, haseł, PESEL-i i plików z danymi.
Klucz lub plik z danymi = blokada, PESEL lub hasło w kodzie = pytanie. Nigdy nie wypisuje znalezionej wartości.
Sprawdzenie: python3 straznik.py --test
shortcut: zna typowe wzorce, nie rozpozna nazwisk ani kwot; nie widzi zmian wysyłanych inaczej niż przez git w Bash."""
import json, os, re, subprocess, sys, tempfile

KLUCZE = re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{36}|\bgithub_pat_\w{40}|\bsk-[\w-]{30}"
                    r"|\bAKIA[0-9A-Z]{16}\b|\bxox[baprs]-[\w-]{15}|\bAIza[\w-]{35}|\bxkeysib-\w{30}")
HASLO = re.compile(r"""(?i)(?:passw(?:or)?d|has[lł]o|secret|token|api_?key)["']?\s*[:=]\s*["']([^"'\s${}<>]{12,})["']""")
PLIK = re.compile(r"(?i)(^|/)(\.env(\.(?!example)[^/]*)?|id_(rsa|ed25519)|budzet-\d{4}-[^/]*\.json)$"
                  r"|\.(pem|p12|pfx|dump|sqlite3?|store|sql\.gz|mobileprovision)$")
OPCJE = ("--no-color", "--no-ext-diff", "-U0")


def pesel(t):
    c = [int(x) for x in t]
    m, d = (c[2] * 10 + c[3]) % 20, c[4] * 10 + c[5]
    return 1 <= m <= 12 and 1 <= d <= 31 and sum(a * b for a, b in zip(c, (1, 3, 7, 9, 1, 3, 7, 9, 1, 3, 1))) % 10 == 0


def git(katalog, *a):
    try:
        r = subprocess.run(["git", "-C", katalog, *a], capture_output=True, timeout=12)
        return r.stdout.decode("utf-8", "replace") if r.returncode == 0 else ""
    except (OSError, subprocess.TimeoutExpired):
        return ""


def szukaj(diff):
    """Zwraca {(rodzaj, plik)} dla dodanych linii diffa."""
    wynik, plik = set(), "?"
    for l in diff.splitlines():
        if l.startswith("+++ "):
            plik = l[4:].strip().strip('"')
            plik = plik[2:] if plik.startswith("b/") else plik
            if plik != "/dev/null" and PLIK.search(plik):
                wynik.add(("plik z danymi lub kluczem", plik))
        elif l.startswith("+"):
            if KLUCZE.search(l):
                wynik.add(("klucz dostępu", plik))
            if HASLO.search(l):
                wynik.add(("możliwe hasło", plik))
            if any(pesel(t) for t in re.findall(r"(?<![\w.])\d{11}(?![\w.])", l)):
                wynik.add(("możliwy PESEL", plik))
    return wynik


def niesledzone(k, dodawane):
    hurt = re.search(r"(^|\s)(-A|--all|\.)(\s|$)", dodawane)
    for f in git(k, "ls-files", "-o", "--exclude-standard").splitlines():
        if hurt or f.split("/")[0] in dodawane:
            try:
                with open(os.path.join(k, f), encoding="utf-8", errors="ignore") as h:
                    tresc = h.read(2_000_000)
            except OSError:
                tresc = ""
            yield f"+++ b/{f}\n" + "\n".join("+" + x for x in tresc.splitlines())


def ocen(polecenie, cwd):
    p = polecenie.replace("\\\n", " ")
    commit = re.search(r"\bgit\b[^;&|\n]*\scommit\b", p)
    push = re.search(r"\bgit\b[^;&|\n]*\spush\b", p)
    if not commit and not push:
        return None, ""
    kat = re.findall(r"""\bgit\s+-C\s+["']?([^"'\s]+)""", p) or re.findall(r"""\bcd\s+["']?([^"'\s;&]+)""", p) or ["."]
    wynik = set()
    for k in {os.path.join(cwd, os.path.expanduser(os.path.expandvars(x))) for x in kat}:
        if not os.path.isdir(k):
            return "deny", "Strażnik danych nie zna folderu repozytorium. Podaj w git -C pełną ścieżkę wprost, bez zmiennej i pętli."
        if commit:
            wynik |= szukaj(git(k, "diff", "--cached", *OPCJE))
            dodawane = " ".join(re.findall(r"\bgit\b[^;&|\n]*\sadd\s([^;&|\n]*)", p))
            if dodawane or re.search(r"\scommit\s+(-\w*a|--all)", p):  # dodanie i commit w jednym poleceniu
                wynik |= szukaj(git(k, "diff", *OPCJE))
            if dodawane:
                for tresc in niesledzone(k, dodawane):
                    wynik |= szukaj(tresc)
        if push:
            wynik |= szukaj(git(k, "log", "-p", *OPCJE, "HEAD", "--not", "--remotes"))
    if not wynik:
        return None, ""
    opis = "; ".join(f"{r}: {f}" for r, f in sorted(wynik)[:8])
    if any(r in ("klucz dostępu", "plik z danymi lub kluczem") for r, _ in wynik):
        return "deny", f"Strażnik danych zatrzymał zapis. Znalezione: {opis}. Usuń to ze zmian; nie cytuj wartości w rozmowie."
    return "ask", f"Strażnik danych: {opis}. Pozwól tylko, jeśli to zmyślone dane testowe."


def test():
    zle, ile = [], 0

    def spr(opis, jest, ma):
        nonlocal ile
        ile += 1
        if jest != ma:
            zle.append((opis, jest, ma))

    with tempfile.TemporaryDirectory() as k:
        def zapisz(f, t):
            with open(os.path.join(k, f), "w") as h:
                h.write(t)
        git(k, "init", "-q")
        git(k, "config", "user.email", "t@t")
        git(k, "config", "user.name", "t")
        zapisz("a.txt", "tekst 12345678901\n")
        spr("czysty", ocen("git add . && git commit -m x", k)[0], None)
        zapisz("b.txt", "gh" + "p_" + "a" * 36)
        spr("klucz, add i commit", ocen("git add -A && git commit -m x", k)[0], "deny")
        spr("klucz poza commitem", ocen("git add a.txt && git commit -m x", k)[0], None)
        git(k, "add", "b.txt")
        spr("klucz w indeksie", ocen("git commit -m x", k)[0], "deny")
        spr("wartość nie wycieka", "aaaa" in ocen("git commit -m x", k)[1], False)
        git(k, "commit", "-qm", "x")
        spr("klucz przy push", ocen("git push", k)[0], "deny")
        spr("inny katalog", ocen(f"git -C {k} push", "/")[0], "deny")
        spr("folder w zmiennej", ocen("for d in a b; do git -C $d push; done", k)[0], "deny")
        spr("inne polecenie", ocen("git status", k)[0], None)
    spr("pesel", bool(szukaj("+++ b/x\n+p = 4405140" + "1359")), True)
    spr("zła suma", bool(szukaj("+++ b/x\n+p = 4405140" + "1358")), False)
    spr("hasło", bool(szukaj("+++ b/x\n+haslo" + ": 'Abcdefgh12345'")), True)
    spr("zmienna", bool(szukaj("+++ b/x\n+password" + "=\"$DB_PASSWORD_X\"")), False)
    spr(".env", bool(szukaj("+++ b/.env\n")), True)
    spr(".env.example", bool(szukaj("+++ b/.env.example\n")), False)
    print("BŁĘDY:" if zle else f"OK: strażnik, {ile} przypadków", *zle)
    sys.exit(bool(zle))


if __name__ == "__main__":
    if "--test" in sys.argv:
        test()
    d = json.load(sys.stdin)
    decyzja, powod = ocen(d.get("tool_input", {}).get("command", ""), d.get("cwd", "."))
    if decyzja:
        print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": decyzja,
                                                 "permissionDecisionReason": powod}}, ensure_ascii=False))
