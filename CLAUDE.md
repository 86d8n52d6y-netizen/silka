# Siłka – zasady pracy dla Claude Code

Wspólne zasady (współpraca, ochrona danych, git, testy, postęp, raport i status): `.claude/rules/wspolne-zasady.md`, wczytywane same. Ten plik ma przed nimi pierwszeństwo.

## Projekt

- „Siłka” (nazwa robocza) to aplikacja webowa (PWA) z ikoną na ekranie początkowym iPhone'a do prowadzenia treningów FBW A i B.
- Jeden użytkownik, który nie jest programistą: Claude buduje, użytkownik testuje i zatwierdza. Odpowiadaj po polsku.
- Dane tylko na telefonie (IndexedDB); bez konta, serwera i chmury. Koszt 0 zł.
- Specyfikacja: `PLAN.md` (tylko lokalnie). Postęp: `POSTEP.md`. Mapa powiązań danych: `MAPA_POWIAZAN.md`.
- Osobny projekt: nie dotykaj repozytoriów ani folderów Gabinetu i Budżetu. Wyjątek: `TESTING.md` Gabinetu wolno przeczytać.

## Start sesji

- Gdzie jesteśmy: drzewko w `POSTEP.md`. Następny etap startuje dopiero po zgodzie użytkownika.
- Użytkownik zwykle zleca pracę z iPhone'a i nie siedzi przy Macu: nie proś o kliknięcia na Macu. Wynik pokazuj tak, żeby dało się go sprawdzić na telefonie: link do PR przed scaleniem, aplikacja z ikony po scaleniu.

## Zasady pracy (obowiązują w każdej sesji)

1. Na starcie sprawdź `node -v`, `npm -v` i wersję iOS na iPhonie i zapisz je w `POSTEP.md`, jeśli się zmieniły.
2. Każde pytanie do użytkownika zadawaj jako wybór z opcji (AskUserQuestion), z rekomendowaną opcją na pierwszym miejscu.
3. Przed zmianą kodu sprawdź `MAPA_POWIAZAN.md`, po zmianie ją zaktualizuj.
4. Po każdym kroku odhacz zadanie w `POSTEP.md`; po każdym etapie uruchom wszystkie testy.
5. Ponytail: najmniejsza zmiana, która w pełni działa; funkcje przeglądarki zamiast bibliotek; zależności tylko z tabeli „Technologia i testy” w `PLAN.md`; bez funkcji, o które użytkownik nie prosił.
6. Design przez skill impeccable; zrzuty z Playwright w wymiarach iPhone'a (tryb jasny, ciemny, duży tekst), a ostateczna ocena na prawdziwym iPhonie.
7. Plan treningowy: maks. 7 ćwiczeń × 3 serie; liczby wyłącznie z `Plan_FBW_2x_REDUKCJA.pdf` i tabel w `PLAN.md`; każda zmiana planu tylko za zgodą użytkownika.
8. Domyślna metoda testowania: Playwright jak w Gabinecie (`TESTING.md`), projekty Chrome i iPhone (WebKit), fikcyjne dane testowe.
9. Repo jest publiczne: żadnych danych osobowych, ciężarów, wag, kluczy ani haseł w kodzie, dokumentach i danych testowych. `PLAN.md` i PDF nigdy nie trafiają do gita.
10. Płatne konta, narzędzia i zakupy tylko po wyraźnej zgodzie użytkownika.

## Git

- Każdy etap na osobnej gałęzi (np. `e1-srodowisko`), commit po każdym kroku, opis po polsku.
- Scalenie do `main` dopiero po akceptacji. Publikacja: push na `main` uruchamia testy i publikację na GitHub Pages.
- Nigdy `git push --force` na `main`, nigdy usuwanie historii.

## Koniec etapu

1. Uruchom wszystkie testy.
2. Zaktualizuj `POSTEP.md` i `MAPA_POWIAZAN.md`.
3. Raport w tabeli: co zrobione, jak to sprawdzić na iPhonie, wyniki testów, co dalej.
4. Zatrzymaj się i zapytaj z opcjami o akceptację. Następny etap nie startuje bez zgody.
