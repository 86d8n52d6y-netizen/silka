# Siłka – mapa powiązań danych

Dla każdej danej: gdzie się ją wpisuje, co przelicza, gdzie musi się pojawić i jakim testem to sprawdzamy.

1. Przed zmianą kodu sprawdź mapę, po zmianie ją zaktualizuj.
2. Nowa dana to nowy wiersz i nowy test.
3. W pełnym teście (E9) każdy wiersz ma test, który przechodzi.

Testy liczą wartości oczekiwane samodzielnie i nie odczytują ich z ekranu, który sprawdzają.
Plan zasila ekran treningu bezpośrednio (cele serii i przerwy), a eksport zbiera serie i ważenia.

Obliczenia wierszy 1–12 są w `src/logic.ts`, a ich testy w `src/logic.test.ts` (E4). Na ekranie treningu (E5) wiersze 1, 6–10, 14–16 sprawdza `e2e/app.spec.ts`; ekrany historii, wagi i Strażnika oraz wiersz 13 w E6 (zrobione: `src/Weight.tsx`, `src/Guard.tsx`, `src/Settings.tsx`; testy ekranów w `e2e/app.spec.ts`, kopii w `src/backup.test.ts`). Historia (`src/History.tsx`, wiersze 1, 8, 9, 12) ma test w `e2e/app.spec.ts`: poprawka i usunięcie przeliczają rekord, wykres i cel. Dane zapisuje `src/db.ts` (IndexedDB `silka`: `sets`, `workouts`).

Decyzje użytkownika (2026-12-08): cel serii = o 1 powtórzenie więcej niż ostatnio; superseria ma jedną przerwę 90–120 s po parze; timer liczy od dolnej granicy przerwy; po 14 dniach spadek 0,6–0,7 kg/tydz. = nic nie zmieniaj.
Przyjęte w E4: skok = najmniejszy z zakresu PDF (dokładny w E6); „spadek” = ciężar niższy niż przed spadkiem przez 2 tygodnie z rzędu; pośrednia praca core z podciągania i RDL (daje ok. 9 serii z tabeli planu).

| # | Dana (gdzie wpisujesz) | Co przelicza | Gdzie musi się pojawić | Test |
| --- | --- | --- | --- | --- |
| 1 | Seria: kg, powtórzenia, RIR (trening na żywo) | Historię ćwiczenia, rekord, objętość tygodnia, podsumowanie sesji (wiersz 26), statystyki (wiersz 27) | Trening (następna seria, tabela „Ostatnio / Dziś”, objętość), Historia, wykres, Pulpit tygodnia, eksport | `e2e/app.spec.ts`: 3 serie sprawdzone w 5 miejscach; 2 lata danych nie spowalniają zapisu |
| 2 | Wszystkie serie w górnej granicy zakresu | Propozycję +skok według ćwiczenia; wybór „zostaw / dołóż” | Cel i podpowiedź przed 1. serią w następnej sesji tego ćwiczenia | Granice: 10/10/9 = bez zmian, 10/10/10 = +skok |
| 3 | Spadek ciężaru w ćwiczeniu głównym | Sygnał Strażnika (2 ćwiczenia, 2 tygodnie z rzędu) | Pulpit tygodnia, ekran Strażnika | Dane z 3 tygodni: sygnał pojawia się dokładnie w 2. tygodniu |
| 4 | Ważenie (ekran Waga) | Średnia tygodniowa (min. 3 pomiary), tempo kg/tydz., sygnał powyżej 0,7 kg/tydz. | Waga, Pulpit, Strażnik | Średnie liczone ręcznie w teście vs aplikacja; `e2e/app.spec.ts`: aplikacja otwarta od wczoraj proponuje dzisiejszą datę, a zastąpienie wpisu widać przed zapisem |
| 5 | Pierwsze 14 dni fazy | Porównanie średnich tygodnia 1 i 2, wiersz tabeli korekty | Strażnik po 14. dniu | 4 przypadki: 0,8 / 0,5 / 0,3 / 0,1 kg |
| 6 | Pozycja planu: serie, zakres, RIR, przerwa | Cele serii, czas timera, limit 7 × 3 | Trening na żywo, timer, edytor planu | Zmiana przerwy zmienia timer w następnej serii; 8. ćwiczenie = ostrzeżenie |
| 7 | Superseria (A5 + A6, B5 + B6) | Kolejność serii i moment startu timera | Trening na żywo | Kolejność A5 s1 → A6 s1 → przerwa |
| 8 | Zamiennik ćwiczenia | Osobną historię i cel z historii zamiennika | Trening, Historia | Zamiana A1 na hack squat nie miesza historii suwnicy |
| 9 | Seria rozgrzewkowa | Nic: nie liczy się do objętości ani rekordów | Tylko lista serii | Rozgrzewka nie zmienia sum |
| 10 | Data treningu A i B | Ostrzeżenie, gdy B wypada wcześniej niż 48 h po A | Pulpit, tylko gdy następny jest B | Daty 24 h, 48 h, 72 h |
| 11 | Start fazy | Tydzień fazy, deload co 6–8 tygodni, koniec po 8–12 tygodniach | Pulpit, Strażnik | Daty graniczne |
| 12 | Edycja lub usunięcie serii po fakcie | Wszystko z wierszy 1–5 od nowa | Wszystkie ekrany powyżej | Edycja serii sprzed 2 tygodni zmienia sygnał |
| 13 | Eksport i import | Pełną kopię serii, ważeń i planu | Plik w aplikacji Pliki | Eksport → usunięcie danych → import → te same sumy, ważenia, plan i skoki; nieudane przywrócenie nic nie zmienia i nie udaje sukcesu |
| 14 | Plan z PDF: ćwiczenia, plany A, B, awaryjny (`src/plan.ts`) | Cele serii, przerwy, skoki, zamienniki, superserie | Ekran planu; później trening na żywo i timer (wiersze 6–8) | `src/plan.test.ts`: wiersze przepisane z tabel PDF; `e2e/start.spec.ts`: 7 / 7 / 6 ćwiczeń na ekranie |
| 15 | Motyw: Granat albo Żółty (zakładka Ustawienia) | Kolory; zapamiętany wybór, zawsze ciemny | Wszystkie ekrany | `e2e/app.spec.ts`: wybór zostaje po ponownym otwarciu |
| 16 | Stan treningu: seria trwa / przerwa do godziny, wybrany zamiennik | Co widać na ekranie po ponownym otwarciu | Ekran treningu, timer, błysk | `e2e/app.spec.ts`: zamknięcie w trakcie przerwy i serii |
| 17 | Notatka treningu | Nic | Ekran treningu; później Historia i eksport | `e2e/app.spec.ts`: notatka zostaje po ponownym otwarciu |
| 18 | Wpisane, niezaliczone kg, powtórzenia i RIR (trening na żywo) | Cel pokazywany na ekranie; po „Seria zrobiona” stają się serią (wiersz 1) | Ekran treningu, także po ponownym otwarciu | `e2e/app.spec.ts`: liczby zostają po przeładowaniu, a seria nie jest jeszcze zapisana |
| 19 | Faza: wyłączona, redukcja, masa; start; data deloadu (ekran „Redukcja i masa”) | Sygnały i kalendarz tylko przy redukcji | Start, ekran fazy | `e2e/app.spec.ts`: bez fazy brak sygnału, po włączeniu jest |
| 20 | Własny skok kg dla ćwiczenia („Kopia i skoki”) | Propozycję „Dołóż” i przyciski −/+ | Ekran treningu | `src/backup.test.ts`, `e2e/app.spec.ts`: skok 2,5 daje 107,5 |
| 21 | Data ostatniej kopii | Przypomnienie po 7 dniach | Start, „Kopia i skoki” | `src/backup.test.ts`: granice 7 dni |
| 22 | Własny plan z edytora (`src/PlanEditor.tsx`): serie, powtórzenia, RIR, przerwa, lista, kolejność i superserie, własne ćwiczenia (`settings.custom`, nigdy nie kasowane) | Cele, kolejność serii, timer, limit 7 × 3; PDF zostaje do przywrócenia | Trening, „Zobacz plan”, kopia danych | `src/plan.test.ts`, `src/backup.test.ts`, `e2e/app.spec.ts`: zmiana serii i przerwy widoczna w treningu |
| 23 | Wybrana zakładka (dotknięcie lub przesunięcie palcem; nie jest zapisywana) | Który ekran widać i czy jest dok treningu; trening, timer i błysk działają na każdej zakładce | Pasek zakładek | `e2e/app.spec.ts`: przesunięcie zmienia zakładkę, przerwa kończy się błyskiem poza zakładką Trening, planu nie da się edytować w treningu |
| 24 | Bieżący czas (`src/useNow.ts`), odświeżany po powrocie do aplikacji | „Dziś” w ważeniu, ostrzeżenia, tydzień fazy, objętość tygodnia | Start, Waga, Redukcja, Historia | `e2e/app.spec.ts`: aplikacja otwarta przez noc |
| 25 | Trwający trening: najwyżej jeden | Podwójne tapnięcie nie zaczyna drugiego treningu, serii ani nie zamyka podsumowania | Start, Trening | `e2e/app.spec.ts`: podwójne tapnięcia |
| 26 | Podsumowanie treningu (`src/Summary.tsx`, liczone z serii, nic nie jest zapisywane) | Czas do ostatniej serii, objętość, nowe rekordy, porównanie z poprzednim treningiem tego samego typu | Koniec treningu, rozwinięty trening w Historii | `src/logic.test.ts`: pierwszy i wyrównany wynik to nie rekord; `e2e/app.spec.ts`: podsumowanie w Historii |
| 27 | Statystyki ćwiczenia (`exerciseStats`, `monthChange` w `src/logic.ts`) | Szacowane 1RM (Epley, 1–12 powtórzeń), największy ciężar, objętość albo suma powtórzeń; zmiana 30 dni wobec poprzednich 30 | Kafle i wykres w Historii | `src/logic.test.ts`: granice 30 i 60 dni, 12 i 13 powtórzeń; `e2e/app.spec.ts`: kafle suwnicy i podciągania, pusty okres |
| 28 | Ćwiczenie poza kolejką: „Zrób teraz” w rozkładzie (`workout.first`) | Kolejność niezrobionych serii w tym treningu; superseria przeskakuje w całości, potem powrót do pominiętych | Trening: bieżąca seria, rozkład, szacowane minuty. Plan, cele i historia bez zmian; w kopii danych nie jest zapisywane, jak timer | `src/logic.test.ts`: kolejność; `e2e/app.spec.ts`: przeskok w przerwie i w trakcie serii, po ponownym otwarciu |
| 29 | Zmieniona nazwa ćwiczenia (`settings.names`, pole „Nazwa” w edytorze planu) | Tylko napis; `id` zostaje, więc historia, rekordy, cele i skoki bez zmian. Bez powtórek nazw; puste pole przywraca pierwszą | Wszystkie ekrany, sygnały, CSV i kopia danych | `src/plan.test.ts`, `src/backup.test.ts`; `e2e/app.spec.ts`: nazwa w treningu i historii, nazwa zajęta, powrót |
| 30 | Rozgrzewka przed treningiem (`src/Warmup.tsx`): godzina końca (`settings.warmupUntil`) i domyślny czas (`settings.warmupMinutes`, 10 min z PDF) | Odliczanie, błysk na końcu, ekran nie gaśnie; start treningu ją przerywa. Nie wchodzi do czasu treningu ani historii | Start, Ustawienia; w kopii danych tylko domyślny czas. Pierścień, błysk i blokada ekranu wspólne z przerwą (`src/ui.tsx`, `src/useFlash.tsx`, `src/useWakeLock.ts`) | `e2e/app.spec.ts`: odliczanie po ponownym otwarciu i na innej zakładce, zmiana czasu, start treningu; `src/backup.test.ts` |
| 31 | Tydzień deloadu (`settings.deloadStart`, 7 dni; trening ma wtedy `workout.deload`) | O serię mniej w każdym ćwiczeniu (14 z 21, decyzja użytkownika), cel taki sam jak ostatnio, bez „Dołóż”. Po deloadzie cele liczą się z ostatniego zwykłego treningu (`withoutDeload`), a podsumowanie go nie porównuje. Statystyki, objętość tygodnia i sygnały liczą go normalnie | Redukcja, Start, Trening, Historia, kalendarz fazy, kopia danych | `src/logic.test.ts`: granice 7 dni, liczba serii, cele po deloadzie; `src/backup.test.ts`; `e2e/app.spec.ts`: włączenie, wyłączenie, trening, tydzień później |
| 32 | Kopia raz w tygodniu (`settings.autoBackup`, domyślnie włączona) | Po „Zakończ trening” otwiera się okno zapisu, gdy od ostatniej kopii minął tydzień (`backupDue`, wiersz 21). iPhone wymaga tapnięcia, więc całkiem bez udziału się nie da. Anulowane nie zmienia daty kopii i wraca po następnym treningu | Koniec treningu, Ustawienia, przypomnienie na starcie; plik kopii z właśnie zakończonym treningiem (`src/saveFile.ts`) | `e2e/app.spec.ts`: anulowanie, zapis, raz w tygodniu, wyłączenie; `src/backup.test.ts` |
