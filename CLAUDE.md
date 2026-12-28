# Siłka – zasady pracy dla Claude Code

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
- Scalenie do `main` dopiero po akceptacji. Push na `main` publikuje aplikację.
- Nigdy `git push --force` na `main`, nigdy usuwanie historii.

## Koniec etapu

1. Uruchom wszystkie testy.
2. Zaktualizuj `POSTEP.md` i `MAPA_POWIAZAN.md`.
3. Raport w tabeli: co zrobione, jak to sprawdzić na iPhonie, wyniki testów, co dalej.
4. Zatrzymaj się i zapytaj z opcjami o akceptację. Następny etap nie startuje bez zgody.

## Testy nie mogą blokować mi myszy

- Testy działające w tle uruchamiaj po każdej zmianie, bez pytania. Tylko na danych testowych, nigdy na prawdziwych.
- Strony i aplikacje webowe testuj w przeglądarce bez okna (tryb headless), nie w moim otwartym Chrome.
- Testy i narzędzia, które przejmują mysz, klawiaturę albo ekran (np. XCUITest na macOS, sterowanie komputerem), uruchamiaj tylko wtedy, gdy odchodzę od komputera:
  1. Zbierz je na jeden raz, przed wdrożeniem lub instalacją.
  2. Zapytaj z opcjami do kliknięcia, czy robię przerwę. Podaj, ile trwały ostatnio i co muszę potwierdzić przed odejściem (np. Touch ID).
  3. Zacznij dopiero, gdy kliknę, że tak.
  4. Jeśli przerwy nie ma, zmiana czeka z wdrożeniem. Napisz mi o tym.
- Nie pomijaj i nie osłabiaj testów po to, żeby nie zajmować myszy.

## Podgląd postępu projektu

- Postęp trzymaj w pliku `POSTEP.md` w głównym folderze: etapy, a pod nimi zadania do odhaczenia (`[x]` zrobione, `[ ]` niezrobione). Jeśli projekt ma już taki plik pod inną nazwą, używaj tamtego i nie twórz drugiego.
- Jeśli nie ma żadnego, przejrzyj projekt, zaproponuj etapy i zapytaj z opcjami, czy się zgadzam. Dopiero potem utwórz plik.
- Odhaczaj zadanie od razu po jego skończeniu.
- Pokazuj podgląd na końcu każdego zadania, tuż przed statusem, oraz zawsze, gdy zapytam, gdzie jesteśmy:

📍 **Etap 3 z 6: Płatności** (4 z 7 zadań)
- ✅ Gotowe: Środowisko, Logowanie
- 🔵 Teraz: (co właśnie skończyłeś lub robisz)
- ⏳ Czeka na mnie: (co mam sprawdzić, wybrać lub zaakceptować; pomiń, jeśli nic)
- ⬜ Dalej: (następne zadanie, potem następne etapy)

- Liczby bierz z pliku. Nie podawaj procentów ani terminów z głowy.
- Pisz prostym językiem, bez nazw plików i funkcji: nie jestem programistą.

## Status na końcu zadania

Każde zadanie, w którym coś zmieniasz, kończ statusem. To ma być ostatnia rzecz w odpowiedzi.

Gdy wszystko jest zrobione i nic nie zostało, na czerwono:

🔴 **WSZYSTKO ZROBIONE, NIC NIE ZOSTAŁO**
🔴 Commit ✓ · Push ✓ · PR ✓ (numer) · Scalone ✓ · Wdrożone ✓ (adres lub wersja)

Gdy czegokolwiek brakuje:

🟡 **JESZCZE NIE KONIEC**
🟡 Zostało: (co dokładnie i czy robisz to Ty, czy ja)

- Status dotyczy bieżącego zadania, a podgląd postępu całego projektu. Kolejne etapy z planu nie blokują czerwonego statusu.
- Przed czerwonym statusem sprawdź każdy punkt naprawdę: czy nie ma niezapisanych zmian, czy gałąź jest na GitHubie, czy PR jest scalony, czy nowa wersja działa tam, gdzie ją wdrożono. Nie zgaduj i nie pisz z pamięci.
- Czerwony status tylko wtedy, gdy przeszły wszystkie testy, także te, które czekały na moją przerwę.
- Jeśli projekt w ogóle nie ma jakiegoś kroku (np. GitHuba albo wdrożenia), napisz przy nim „nie dotyczy”. Krok pominięty to nie „nie dotyczy”, tylko żółty status.
- Status tylko informuje. Nie jest zgodą na push, scalenie ani wdrożenie: o nie pytaj tak jak dotąd.
