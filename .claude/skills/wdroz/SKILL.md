---
name: wdroz
description: Pełne wdrożenie bieżących zmian jednym poleceniem – testy, commit, push, PR, scalenie, publikacja i sprawdzenie, że nowa wersja działa.
disable-model-invocation: true
allowed-tools: Bash(git status *) Bash(git log *)
---

# Wdrożenie

Wpisanie `/wdroz` to zgoda użytkownika na cały pakiet dla **bieżących** zmian: commit, push, PR, scalenie i publikację. Nie pytaj o każdy krok osobno. Zgoda nie obejmuje zakupów, kasowania danych, zatwierdzania wzorców wyglądu ani zmian spoza tego zadania.

`CLAUDE.md` projektu ma pierwszeństwo przed tą instrukcją.

## Stan teraz

!`git status -sb || true`

!`git log --all --oneline -5 || true`

## Kroki

1. **Stan** jest wyżej; sprawdź jeszcze otwarte PR. Jeśli inna rozmowa już to scaliła lub nad tym pracuje, powiedz o tym i nie powtarzaj jej kroków. Nic do wdrożenia: napisz to i zakończ.
2. **Zakres.** Przejrzyj diff. Dodawaj pliki po nazwie, nigdy `git add -A`. Zmiany spoza zadania zostaw i wymień w raporcie, chyba że pamięć projektu każe o nich nie przypominać. Jeśli przez nie publikacja odmawia („czysty `main`”), scal i publikuj z osobnego `git worktree`, a potem go usuń. Prywatne dane w zmianach zadania zatrzymują wdrożenie; w pliku obok: pomiń go i ostrzeż.
3. **Testy:** komplet wymagany w projekcie. Gdy w folderze leżą cudze zmiany, testuj na czystej kopii, żeby sprawdzić dokładnie to, co wdrażasz. Testy przejmujące mysz: najpierw pytanie, czy użytkownik odchodzi od Maca; bez przerwy nie wdrażaj.
4. **Dokumenty**, których projekt wymaga po zmianie (`POSTEP.md`, mapa powiązań itp.).
5. **Commit, push, PR** osobnymi poleceniami, z gałęzi, nie z `main`. Opis: co i dlaczego.
6. **Przed scaleniem** zapisz numer działającej wersji i sposób jej przywrócenia, a przy zmianie bazy zrób kopię. Sprawdź też, czy publikacja w ogóle może się udać (blokada, trwająca inna publikacja, warunki skryptu). Jeśli nie, zatrzymaj się tutaj i zapytaj, żeby `main` nie wyprzedził strony. Przy blokadzie podaj jej wiek i czy widać działającą publikację; cudzą usuń tylko po wyraźnej zgodzie użytkownika w tej rozmowie.
7. **Scalenie** po zielonych sprawdzeniach PR, jeśli projekt je ma. Gdy system zablokuje scalenie, zadaj jedno pytanie o ten konkretny PR; nie obchodź blokady.
8. **Publikacja** według wiersza „Publikacja” w `CLAUDE.md` projektu. Brak opisu: sprawdź `README.md` i `.github/workflows`, a potem zapytaj, nie zgaduj.
9. **Dowód.** Sprawdź, że działa właśnie nowa wersja, nie tylko że strona odpowiada lub aplikacja się otwiera. Komunikat skryptu „Opublikowano” nie jest dowodem.
10. **Próba.** Sprawdź 3–5 najważniejszych rzeczy i zmieniony ekran według `proba.md` z folderu tej komendy (w chmurze może go nie być: wybierz je z `CLAUDE.md`). Coś nie działa: powiedz to od razu i zaproponuj `/cofnij`.
11. **Raport**: wynik próby, numer poprzedniej wersji i co zostało do sprawdzenia przez użytkownika, podgląd postępu i status. Gdy zmiany nie widać jeszcze na żadnym ekranie, napisz to wprost.
