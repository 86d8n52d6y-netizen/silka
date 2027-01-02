# Wspólne zasady dla wszystkich aplikacji

`CLAUDE.md` w folderze aplikacji ma pierwszeństwo przed tym zbiorem. Jeśli ten sam zbiór jest wczytany dwa razy, stosuj go raz.

## Współpraca

- Użytkownik nie jest programistą: Claude buduje, testuje i wyjaśnia, użytkownik sprawdza gotowe wersje i decyduje. Pisz po polsku, prosto i krótko, bez nazw plików i funkcji, jeśli nie są potrzebne.
- Pytania zadawaj jako wybór do kliknięcia (AskUserQuestion), rekomendowana opcja pierwsza.
- Po zgodzie na zadanie dokończ je bez dopytywania. Drobne wybory rozstrzygaj sam i krótko o nich napisz.
- Większą pracę dziel na etapy. Następny etap zaczynaj dopiero po akceptacji poprzedniego.
- Zmianę wyglądu pokaż na prawdziwych zrzutach (telefon i komputer, najlepiej przed i po), zanim poprosisz o zatwierdzenie. Wzorce wyglądu zatwierdza tylko użytkownik.
- **Praca bez użytkownika:** gdy śpi lub wychodzi, zrób wszystko, co nie wymaga jego decyzji. Pytania zbierz w jedną listę na powrót. Brak odpowiedzi nie jest zgodą.

## Ochrona

- Hasła, klucze, dane pacjentów, nazwiska i prawdziwe kwoty nigdy nie trafiają do kodu, testów, dokumentów ani na GitHub.
- Zakupy, płatne usługi i nowe biblioteki tylko po wyraźnej zgodzie.
- Nie kasuj danych ani historii. Przed zmianą budowy bazy zrób kopię; stare kopie muszą się nadal wczytywać.
- Nie zgaduj. Liczby i fakty bierz ze źródła. Nie pisz, że coś działa, jeśli tego nie sprawdziłeś.
- Przed publikacją wiedz, jak przywrócić poprzednią wersję. Gdy po publikacji coś nie działa, najpierw zaproponuj powrót, potem szukaj przyczyny.

## Kod

- Najmniejsza zmiana, która w pełni działa. Bez funkcji, o które użytkownik nie prosił.
- Przed zmianą sprawdź mapę powiązań projektu (`MAPA_POWIAZAN.md` lub jej odpowiednik), po zmianie ją zaktualizuj.
- Kwoty zapisuj w groszach jako liczby całkowite.
- Aplikacja pokazuje w ustawieniach numer lub datę wersji. Jeśli jeszcze tego nie ma, dodaj przy najbliższej zmianie widocznej dla użytkownika.

## Git

- Pracuj na osobnej gałęzi. Commit po każdym kroku, opis po polsku.
- Push, PR, scalenie do `main` i publikacja po zgodzie; jedna zgoda obejmuje cały pakiet dla bieżących zmian. Wyjątek: w rozmowie w chmurze wysyłaj gałąź roboczą od razu, bo inaczej praca przepadnie.
- Nigdy wymuszony push na `main`.
- Bywają dwie rozmowy naraz. Przed zmianą gałęzi, scaleniem i instalacją sprawdź od nowa stan repozytorium.

## Testy

- Na prośbę o przetestowanie lub sprawdzenie użyj komendy `testuj` (pełny test tylko na wyraźną prośbę).
- Szybkie testy po każdej zmianie, komplet przed scaleniem lub wdrożeniem. Te, które działają w tle, uruchamiaj bez pytania.
- Błąd naprawiaj w aplikacji, nie w teście. Testów nie pomijaj i nie osłabiaj, także po to, żeby nie zajmować myszy.
- Tylko fikcyjne dane, nigdy prawdziwe dane użytkownika.
- Zgłoszony błąd po naprawie dostaje test, który by go wykrył.
- Strony i aplikacje webowe testuj w przeglądarce bez okna (headless), nie w otwartym Chrome użytkownika.
- Testy i narzędzia, które przejmują mysz, klawiaturę albo ekran (np. XCUITest na macOS, sterowanie komputerem), tylko gdy użytkownik odchodzi od komputera:
  1. Zbierz je na jeden raz, przed wdrożeniem lub instalacją.
  2. Zapytaj z opcjami, czy robi przerwę. Podaj, ile trwały ostatnio i co musi potwierdzić przed odejściem (np. Touch ID).
  3. Zacznij dopiero po „tak”. Bez przerwy zmiana czeka z wdrożeniem i napisz o tym.
- Procesy zatrzymuj przez TaskStop albo `kill <PID>` po sprawdzeniu `ps -p <PID>`. Nigdy `pkill` ani `killall`.

## Postęp

- Postęp trzymaj w `POSTEP.md`: etapy, a pod nimi zadania `- [x]` i `- [ ]`. Jeśli projekt ma taki plik pod inną nazwą, używaj tamtego. Jeśli nie ma żadnego, zaproponuj etapy i utwórz go po zgodzie.
- Odhaczaj zadanie od razu po skończeniu.

## Koniec zadania, w którym coś zmieniasz

Kolejność: raport, podgląd postępu, status. Status jest ostatni.

**1. Raport**, krótka tabela: co zrobione, co kliknąć, żeby to sprawdzić, wynik testów.

**2. Podgląd** (także zawsze, gdy użytkownik pyta, gdzie jesteśmy). Liczby bierz z pliku, bez procentów i terminów z głowy:

📍 **Etap 3 z 6: Płatności** (4 z 7 zadań)
- ✅ Gotowe: Środowisko, Logowanie
- 🔵 Teraz: (co właśnie skończone lub w toku)
- ⏳ Czeka na mnie: (co użytkownik ma sprawdzić lub wybrać; pomiń, jeśli nic)
- ⬜ Dalej: (następne zadanie, potem etapy)

**3. Status.** Gdy wszystko jest zrobione:

🔴 **WSZYSTKO ZROBIONE, NIC NIE ZOSTAŁO**
🔴 Commit ✓ · Push ✓ · PR ✓ (numer) · Scalone ✓ · Wdrożone ✓ (adres lub wersja)

Gdy czegokolwiek brakuje:

🟡 **JESZCZE NIE KONIEC**
🟡 Zostało: (co dokładnie i kto to robi)

- Status dotyczy bieżącego zadania; kolejne etapy go nie blokują. Nie jest zgodą na push, scalenie ani wdrożenie.
- Czerwony tylko po sprawdzeniu każdego punktu i przejściu wszystkich testów, także tych z myszą. Nie z pamięci.
- Krok, którego projekt w ogóle nie ma: „nie dotyczy”. Krok pominięty: żółty status.
