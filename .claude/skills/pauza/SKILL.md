---
name: pauza
description: Bezpieczne przerwanie pracy – zapis zmian i notatka, od czego zacząć. Użyj, gdy użytkownik wyłącza komputer, kończy mu się limit albo każe zapisać i przerwać pracę.
allowed-tools: Bash(git status *) Bash(git log *)
---

# Pauza

Liczy się czas: najpierw zabezpiecz pracę, potem opisuj.

## Stan teraz

!`git status -sb || true`

!`git log --all --oneline -5 || true`

## Kroki

1. Zatrzymaj własne procesy w tle (TaskStop lub `kill <PID>`). Nie zaczynaj niczego nowego.
2. Zapisz zmiany tego zadania commitem na gałęzi roboczej, nigdy na `main`. Niedokończone oznacz w opisie „w toku”. Cudzych zmian nie dodawaj.
3. Zaktualizuj `HANDOFF.md` w głównym folderze, najwyżej 25 linii, bez prywatnych danych: cel, co zrobione, co niedokończone, **czego próbowano bez skutku i dlaczego**, **następny krok**, co czeka na użytkownika, wynik ostatnich testów. Dołącz do commita.
4. Wyślij gałąź roboczą na GitHub. Bez PR, scalenia i publikacji.
5. Odpowiedz w 3 zdaniach: co zapisane, od czego zaczniemy, czy można wyłączyć komputer. Jeśli coś się nie zapisało, napisz to jako pierwsze.

**Powrót** („dalej”, „wróciłem”): przeczytaj `HANDOFF.md`, porównaj ze stanem repozytorium i zacznij od następnego kroku. Nie powtarzaj prób opisanych jako nieudane, chyba że zmieniły się warunki. Po skończeniu zadania usuń notatkę albo przywróć ją do postaci, jakiej wymaga projekt.
