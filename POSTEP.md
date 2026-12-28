# Siłka – postęp

## Drzewko

- [x] E0 Plan
  - [x] Research aplikacji, Reddita i forów
  - [x] Plan ćwiczeń zaktualizowany do 7 × 3
  - [x] Mapa powiązań danych
  - [x] Akceptacja zakresu
- [x] E1 Środowisko: Vite, repo, GitHub Pages, ikona na iPhonie
  - [x] Vite + React + TypeScript, PWA (offline, auto-aktualizacja), robocza ikona
  - [x] Testy: Vitest 1/1, Playwright 4/4 (Chrome + iPhone/WebKit, axe)
  - [x] Publiczne repo `silka`, GitHub Actions, testy na GitHubie zielone
  - [x] Scalenie do `main` i adres GitHub Pages działa
  - [x] Ikona na iPhonie: pełny ekran, działa w trybie samolotowym, przechowywanie trwałe
- [x] E2 Dane planu z PDF
  - [x] Decyzje: skoki jak w PDF (dokładne w E6), cały sprzęt jest, redukcja i masa jako funkcje do włączenia (bez daty startu)
  - [x] Ćwiczenia, plany A, B i awaryjny, skoki, wskazówki i zamienniki w `src/plan.ts`
  - [x] Test zgodności z tabelami (Vitest 6/6), plan na ekranie (Playwright 6/6)
  - [x] Akceptacja i scalenie do `main` (uzupełnienia: B1 = RDL, przerwy awaryjnego z A/B, skoki zamienników)
- [x] E3 Design: 5 kierunków, wybór, `DESIGN.md`
  - [x] `PRODUCT.md` (telefon w ręce, cel serii największy, standardowy tekst)
  - [x] 5 makiet w `public/design/` (tymczasowe), Vitest 6/6, Playwright 18/18
  - [x] Wybór: 3. Tablica odjazdów, żółty + granat, duży pierścień od „Zaczynam serię” (seria = 2 tapnięcia; w E5 zamiast jednego z `PLAN.md`)
  - [x] Akceptacja makiety: zawsze ciemny, motywy Granat i Żółty (2026-12-08)
  - [x] Usunięte odrzucone makiety (została `public/design/index.html`)
  - [x] `DESIGN.md` (przegląd impeccable przed E5)
- [x] E4 Logika i testy Vitest
  - [x] Decyzje: cel +1 powt., superseria 90–120 s po parze, timer od dolnej granicy, 0,6–0,7 kg = nic nie zmieniaj
  - [x] Progresja, objętość, rekordy, przebieg treningu, Strażnik, protokół 14 dni (`src/logic.ts`), testy wierszy 1–12 mapy
  - [x] Przykłady i przyjęte interpretacje zaakceptowane (2026-12-08)
- [x] E5 Trening na żywo z timerem
  - [x] Decyzja: koniec przerwy to tylko błysk (bez dźwięku)
  - [x] Ekran startowy, trening, superserie, zamienniki, rozgrzewka, „Inny wynik”, cofnięcie serii, notatka, ostrzeżenie 48 h, trening awaryjny
  - [x] Zapis po każdej serii (IndexedDB), ekran nie gaśnie, motywy Granat i Żółty; makieta usunięta
  - [x] Testy: Vitest 32/32, Playwright 13/13 (offline tylko w Chrome)
  - [x] Sprawdzone na iPhonie, zaakceptowane (2026-12-08)
  - Poza E5, do zaplanowania: edytor planu (moduł 1), ekran Strażnika z włączaniem redukcji i masy
- [x] E6 Historia, waga, kopia
  - [x] Część 1: historia, wykresy, rekordy, poprawianie i usuwanie serii oraz treningów
  - [x] Część 2: waga, ekran redukcji i masy (Strażnik), kopia JSON/CSV z przywracaniem, własne skoki, przypomnienie o kopii
  - [x] Testy: Vitest 39/39, Playwright 31/31 (offline tylko w Chrome); stara baza rozszerza się bez utraty danych
  - [x] Zaakceptowane na iPhonie (2026-12-08)
- [x] Edytor planu (z modułu 1, dodany przed E7)
  - [x] Serie, powtórzenia, RIR, przerwy, dodawanie i usuwanie w limicie 7 × 3, powrót do PDF
  - [x] Po uwagach: kolejność, zwinięte ćwiczenia, superserie, własne ćwiczenia
  - [x] Akceptacja (2026-12-08, start E7)
- [x] E7 Test 14 dni na siłowni
  - [x] Start 2026-12-08
  - [x] Raport po 14 dniach: działa dobrze, zamknięte (2026-12-23)
- [x] E9 Pełen test aplikacji, przebieg 1
  - [x] Obecne testy: Vitest 45/45, Playwright 39/39
  - [x] Brakujące testy: cały B i awaryjny, sygnały masy, CSV, pełna kopia, podwójne tapnięcia, 2 lata danych, wygląd każdego ekranu
  - [x] 10 błędów odtworzonych testem i naprawionych; Playwright 69/69, dwa razy z rzędu
  - [x] Akceptacja i scalenie (2026-12-23, PR #17)
- [x] E8 Rozszerzenia (decyzje 2026-12-23: układ jak GainFlow w naszych kolorach; 2026-12-24 zastąpione wersją „Pierścienie” z menu na dole)
  - [x] Makiety na iPhonie: Start z tygodniem, Trening, Podsumowanie, Statystyki; zaakceptowane (2026-12-23)
  - [x] Wygląd, statystyki ćwiczenia, podsumowanie treningu, wykres z dotykiem w dowolnym miejscu
  - [x] Akceptacja i scalenie wyglądu (2026-12-23, PR #18)
  - [x] Ćwiczenie poza kolejką, gdy maszyna jest zajęta: „Zrób teraz” (prośba 2026-12-23)
  - [x] Zmiana nazw ćwiczeń w zakładce Plan (prośba 2026-12-23)
  - [x] Timer rozgrzewki przed treningiem, z domyślnym czasem do ustawienia (prośba 2026-12-23)
  - [x] Akceptacja „Zrób teraz”, nazw i rozgrzewki: razem w PR #19, scalenie po zielonych testach (2026-12-23)
  - [x] Tydzień deloadu: po 2 serie w każdym ćwiczeniu, 14 z 21 (decyzja 2026-12-23)
  - [x] Poprawka: superseria z różną liczbą serii w parze robi tyle serii, ile jest w planie
  - [x] Kopia raz w tygodniu: okno zapisu samo po treningu (prośba 2026-12-23; iPhone wymaga tapnięcia „Zachowaj w Plikach”)
  - [x] Akceptacja deloadu i kopii: też w PR #19, scalenie po zielonych testach; wcześniej kopia danych na telefonie (2026-12-23)
  - [x] Nowości z PR #18 i #19 sprawdzone na iPhonie: działa wszystko (2026-12-24)
  - [x] Rozgrzewka jako pierwszy krok treningu: rusza sama po starcie, potem ćwiczenia (prośba 2026-12-24)
  - [x] Akceptacja i scalenie rozgrzewki w treningu (2026-12-24, PR #20), opublikowana aplikacja sprawdzona
  - [x] Trzy makiety całkowicie nowego wyglądu na wzór Apple Fitness; wybrana wersja 1 „Pierścienie” (2026-12-24)
  - [x] Nowy wygląd: kolorowe kafle, pierścień serii, piktogramy ćwiczeń, menu na dole, jeden zestaw kolorów, Redukcja w zakładce Waga
  - [x] Kafle serii do tapnięcia: poprawka kg i powtórzeń także w zapisanej serii (prośba 2026-12-24)
  - [x] Sztanga zamiast wykresu kołowego w „Ten tydzień” i w podsumowaniu (prośba 2026-12-24)
  - [x] Akceptacja i scalenie nowego wyglądu (2026-12-24, PR #21), opublikowana aplikacja sprawdzona
  - [x] Start bez kafli ćwiczenia i wagi, bo powtarzały zakładki z menu (prośba 2026-12-24)
  - [x] Nowa wersja włącza się sama po powrocie do aplikacji, nigdy w treningu (2026-12-24)
  - [x] Publikacja obu zmian (2026-12-24, PR #22), opublikowana aplikacja sprawdzona
  - [x] Mój tydzień: kalendarz miesiąca z siłownią, biegiem i boksem (na prośbę użytkownika), dopisywanie tapnięciem dnia, ostrzeżenia z PDF, serie na mięśnie z celem (zgoda 2026-12-24)
  - [x] Kopia danych na telefonie, akceptacja i scalenie „Mojego tygodnia” (2026-12-24, PR #23), opublikowana aplikacja sprawdzona
- [x] E9 Pełen test aplikacji, przebieg końcowy i lista na iPhonie
  - [x] Przegląd całego kodu i robot tapiący losowo po całej aplikacji w obu przeglądarkach
  - [x] Naprawione: seria zapisana dwa razy przy wolnym zapisie (wysoki priorytet)
  - [x] Naprawione: po zerwaniu połączenia z bazą żaden zapis się nie udawał (wysoki)
  - [x] Naprawione: to samo ćwiczenie dwa razy w planie, gdy zapis trwa (niski); to samo ostrzeżenie o boksie dwa razy (niski)
  - [x] Praca bez internetu sprawdzana też w przeglądarce iPhone'a (wcześniej pomijana)
  - [x] Akceptacja raportu, scalenie poprawek (2026-12-24, PR #24), opublikowana aplikacja sprawdzona
  - [x] Lista na prawdziwym iPhonie: tryb samolotowy, ekran nie gaśnie, błysk po przerwie, obsługa kciukiem, kopia do Plików (potwierdzone przez użytkownika 2026-12-24)
- [x] E10 Nowy wygląd „Szkło” (prośba 2026-12-27, na podstawie nagrań)
  - [x] Decyzje: rysowane światło bez zdjęć, nowy wygląd i ruch wszędzie, od nowa ułożony tylko Start; dodatki: mapa mięśni, „+”, pełny ekran serii, podsumowanie miesiąca, „Wróć” (2026-12-28)
  - [x] Pięć makiet na iPhonie; wybrana wersja 5 „Barwy” (2026-12-28)
  - [x] Wygląd: szklane kafle w kolorze miary, kolorowe dni w kalendarzu; ruch tylko w CSS
  - [x] Start jako pulpit, mapa mięśni, podsumowanie miesiąca; sztanga została w podsumowaniu treningu
  - [x] „+”, „Wróć” i seria na pełnym ekranie
  - [x] Vitest 70/70, kontrast na zrzutach, 360 px i duży tekst
  - [x] Playwright 110/110 (Chrome i iPhone)
  - [x] Akceptacja i scalenie (2026-12-29, PR #26), opublikowana aplikacja sprawdzona
  - [x] Sprawdzone na iPhonie przez użytkownika (2026-12-29)

## Środowisko

| Element | Wersja | Sprawdzono |
| --- | --- | --- |
| Node.js | v26.13.1 | 2026-12-23 |
| npm | 11.20.0 | 2026-12-23 |
| git | 2.54.0 | 2026-12-07 |
| GitHub CLI | zalogowany | 2026-12-07 |
| Vite / React / TypeScript | 8.4 / 19.3 / 7.0 | 2026-12-07 |
| vite-plugin-pwa / Vitest / Playwright | 2.0 / 5.1 / 1.65 | 2026-12-07 |
| iOS na iPhonie | 26 lub nowszy | 2026-12-07 |

## Dziennik

| Data | Etap | Co zrobione |
| --- | --- | --- |
| 2026-12-07 | E0 | Zakres zaakceptowany, zgoda na publiczne repo `silka`, folder startowy |
| 2026-12-07 | E1 | Szkielet PWA, testy, repo `silka`, Actions → Pages (commit e958c37) |
| 2026-12-07 | E1 | Sprawdzone na iPhonie: ikona, pełny ekran, offline, przechowywanie trwałe. Etap zaakceptowany |
| 2026-12-08 | E2 | Dane planu A, B i awaryjnego z PDF, test zgodności, plan widoczny w aplikacji |
| 2026-12-08 | E2 | Etap zaakceptowany, PR #2 scalony |
| 2026-12-08 | E3 | `PRODUCT.md`, 5 makiet kierunków z działającą przerwą |
| 2026-12-08 | E3 | Wybrana Tablica odjazdów; makieta z pierścieniem, żółto-granatowa |
| 2026-12-08 | E3 | Makieta: wyraźniejszy Liquid Glass (pasek górny i dolny, przyciski, tarcza w pierścieniu) |
| 2026-12-08 | E3 | Kolory: zawsze ciemny, dwa motywy do wyboru (Granat jak Gabinet — jednorazowo odczytane style za zgodą — oraz czarny z żółtym); zastępuje żółto-granatową |
| 2026-12-08 | E3 | Etap zaakceptowany, `DESIGN.md` |
| 2026-12-08 | E4 | Obliczenia i testy Vitest 29/29, przykłady do sprawdzenia |
| 2026-12-08 | E4 | Etap zaakceptowany |
| 2026-12-08 | E5 | Ekran treningu z timerem i zapisem w telefonie, gotowy do testu |
| 2026-12-08 | E5 | Poprawka: trening bez serii nie zostaje w pamięci |
| 2026-12-08 | E5 | Prośba z testu: wpisane liczby serii zapisują się same |
| 2026-12-08 | E5 | Prośba z testu: podpowiedź „zostaw / dołóż” z wyborem; wykresy zostają w E6 |
| 2026-12-08 | E6 | Część 1: historia z wykresem i usuwaniem |
| 2026-12-08 | E6 | Część 2: waga, redukcja, kopia, skoki |
| 2026-12-08 | E6 | Etap zaakceptowany |
| 2026-12-08 | Edytor | Edytor planu przed E7 |
| 2026-12-08 | Edytor | Poprawka: dwie szybkie zmiany w edytorze nie nadpisują się (złapały to testy na GitHubie) |
| 2026-12-08 | E7 | Start testu 14 dni; poprawki z testu dopisywane tutaj |
| 2026-12-08 | E7 | Prośba z testu: zakładki na górze, przesuwanie ekranów palcem, mniejszy kafelek startowy, kolory w Ustawieniach |
| 2026-12-23 | E7 | Test 14 dni zakończony, zaakceptowany |
| 2026-12-23 | E9 | Pełny test, przebieg 1: naprawione m.in. zła data ważenia rano, ucięty cel z ułamkiem, fałszywe „Przywrócono”, wolna Historia przy 2 latach danych |
| 2026-12-23 | E8 | Makiety zaakceptowane; tabela „Ostatnio / Dziś”, podsumowanie treningu, statystyki z 1RM i zmianą z 30 dni |
| 2026-12-23 | E8 | „Zrób teraz”: ćwiczenie poza kolejką, gdy maszyna jest zajęta |
| 2026-12-23 | E8 | Zmiana nazw ćwiczeń w zakładce Plan; historia i rekordy zostają |
| 2026-12-23 | E8 | Timer rozgrzewki: 10 min z PDF, domyślny czas do zmiany w Ustawieniach |
| 2026-12-23 | E8 | Tydzień deloadu włączany w zakładce Redukcja; poprawiona superseria z różną liczbą serii |
| 2026-12-23 | E8 | Raz w tygodniu po treningu samo otwiera się okno zapisu kopii |
| 2026-12-24 | E8 | Rozgrzewka jest częścią treningu: rusza sama po „Zacznij Trening” i liczy się do jego czasu |
| 2026-12-24 | E8 | Nowy wygląd „Pierścienie”: menu na dole, sztanga tygodnia, poprawianie serii przez kafle |
| 2026-12-24 | E8 | „Mój tydzień”: kalendarz z siłownią, biegiem i boksem, ostrzeżenia z zasad PDF, serie na mięśnie przeniesione z Historii |
| 2026-12-24 | E9 | Test końcowy: 4 błędy znalezione i naprawione, m.in. zdublowana seria przy wolnym zapisie i zapis po długim uśpieniu aplikacji |
| 2026-12-24 | E9 | Poprawki opublikowane (PR #24), lista na iPhonie potwierdzona, etap zamknięty |
| 2026-12-28 | E10 | Pięć makiet nowego wyglądu; wybrana wersja 5 „Barwy” (barwione szkło) |
| 2026-12-28 | E10 | Nowy wygląd i ruch, Start jako pulpit, mapa mięśni, podsumowanie miesiąca, „+”, „Wróć”, seria na pełnym ekranie; gotowe do akceptacji |
| 2026-12-29 | E10 | Nowy wygląd opublikowany (PR #26), działanie na iPhonie potwierdzone, etap zamknięty |
