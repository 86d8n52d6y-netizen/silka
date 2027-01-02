---
name: pauza
description: Bezpieczne przerwanie pracy – zapis zmian i notatka, od czego zacząć. Użyj, gdy użytkownik wyłącza komputer, kończy mu się limit albo każe zapisać i przerwać pracę.
allowed-tools: Bash(git status *) Bash(git log *)
---

# Pauza

Liczy się czas. Ta komenda jest zgodą na wysłanie gałęzi roboczej, a odpowiedź z kroku 5 zastępuje zwykły raport, podgląd postępu i status.

## Stan teraz

!`git status -sb || true`

!`git log --all --oneline -5 || true`

## Kroki

1. Zatrzymaj własne procesy w tle (TaskStop lub `kill <PID>`). Nie zaczynaj niczego nowego.
2. Zapisz zmiany tego zadania commitem na gałęzi roboczej, nigdy na `main`; jeśli praca leży na `main`, załóż gałąź o nazwie zadania. Niedokończone oznacz w opisie „w toku”. Cudzych zmian nie dodawaj i wymień je w notatce.
3. Zaktualizuj `HANDOFF.md` w głównym folderze, Twoja część najwyżej 25 linii, bez prywatnych danych. Wpisy innych rozmów zostaw, dopisz swoją część: cel, co zrobione, co niedokończone, **czego próbowano bez skutku i dlaczego**, **następny krok**, co czeka na użytkownika, wynik ostatnich testów (uruchom tylko, gdy trwają kilka sekund). Dołącz do commita.
4. Wyślij gałąź roboczą na GitHub. Bez PR, scalenia i publikacji. Jeśli w folderze leżą cudze niezapisane zmiany, wróć na gałąź, na której były, żeby nie trafiły do Twojej.
5. Odpowiedz w 3 krótkich zdaniach: co zapisane i na jakiej gałęzi, od czego zaczniemy, czy można wyłączyć komputer. Jeśli coś się nie zapisało, napisz to jako pierwsze.

**Powrót** („dalej”, „wróciłem”): znajdź notatkę: `HANDOFF.md` może być nowszy na gałęzi roboczej niż na `main`, więc sprawdź też ostatnie gałęzie. Przejdź na gałąź z notatki, porównaj ze stanem repozytorium i zacznij od następnego kroku. Nie powtarzaj prób opisanych jako nieudane, chyba że zmieniły się warunki. Po skończeniu zadania usuń z notatki swoją część albo przywróć plik do postaci, jakiej wymaga projekt.
