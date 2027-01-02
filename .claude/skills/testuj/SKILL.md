---
name: testuj
description: Test aplikacji według stałych kroków, na fikcyjnych danych, z raportem prostym językiem. Użyj zawsze, gdy użytkownik prosi o przetestowanie, sprawdzenie lub zweryfikowanie aplikacji albo zmiany („przetestuj”, „sprawdź, czy działa”, „zrób pełny test”). Bez dopisku sprawdza ostatnie zmiany, „pełny” sprawdza całą aplikację.
argument-hint: "[pełny] [ekran lub funkcja]"
---

# Testowanie

Dwa tryby. **Krótki** (domyślny): to, co się zmieniło, i miejsca z tym powiązane. **Pełny**: cała aplikacja. Podany ekran lub funkcja zawęża każdy z nich.

Test szuka błędów, nie potwierdza, że jest dobrze. W aplikacji niczego nie zmienia: błędy zgłasza, a naprawia dopiero po zgodzie użytkownika (chyba że test jest częścią zleconej zmiany).

Zasady testowania z `CLAUDE.md` i `TESTING.md` projektu mają pierwszeństwo i są częścią kroku 2. Listę ryzyk każdej aplikacji zawiera `aplikacje.md` z folderu tej komendy; gdy go nie ma (chmura) albo nie ma w nim tej aplikacji, ułóż ją z `CLAUDE.md` i `MAPA_POWIAZAN.md`.

## Kroki

1. **Bezpieczny start.** Ustal zakres: w krótkim trybie niezapisane zmiany i commity spoza `main`, a gdy ich brak, ostatnie scalenie. Pracuj na kopii w osobnym folderze poza projektem (`git archive` albo `git worktree`), z osobną bazą i fikcyjnymi danymi. Potwierdź, że testowany serwer działa z tej kopii: konfiguracja testów może po cichu użyć innego, już uruchomionego pod tym samym adresem. Nie zatrzymuj cudzych procesów, wybierz inny port.
2. **Istniejące testy.** Krótki: szybkie i te dla zmienionych miejsc. Pełny: wszystkie. Zapisz liczby: przeszło, nie przeszło, pominięte. Obejrzyj też zmiany w samych testach: jeśli któryś osłabiono, uruchom jego poprzednią wersję na nowym kodzie. Niezależne części uruchamiaj równolegle, bez przeciążania Maca.
3. **Przeklikanie.** Użyj skilla `supermatt:qa`, jeśli jest; raport i tak według wzoru niżej. Funkcji, której nie ma na żadnym ekranie, nie da się przeklikać: sprawdź ją w kodzie i napisz użytkownikowi, że jeszcze jej nie zobaczy. Krótki: zmienione ekrany. Pełny: najpierw spis wszystkich ekranów i przycisków, potem każdy z nich: dodaj, popraw, usuń, anuluj. Gdy zmiana powstała w tej rozmowie, oraz zawsze w trybie pełnym, zleć to osobnemu agentowi, który dostaje tylko zakres, opis oczekiwanego działania i polecenie znalezienia błędów.
4. **Czy dane naprawdę są.** Po każdym zapisie zamknij i otwórz aplikację, a potem sprawdź wartość. Napis „Zapisano” nie jest dowodem.
5. **Liczby.** Policz kwoty i sumy osobno z danych wejściowych, nie kodem aplikacji, i porównaj z ekranem, raportem i plikiem.
6. **Reguły na losowych danych.** Wypisz 3–6 reguł, które zawsze muszą być prawdą (suma części równa całości, dodanie i usunięcie wraca do tej samej kwoty, zapis i odczyt kopii dają to samo). Sprawdź każdą na co najmniej 1000 przypadków ze stałym ziarnem, zwykłą pętlą, bez nowej biblioteki. Dobieraj też granice: 0, 1 grosz, maksimum, przełom miesiąca i roku.
7. **Psucie na siłę.** Puste i złe pola, bardzo długi tekst, emoji, podwójne kliknięcie, zamknięcie w trakcie zapisu, brak internetu, zły plik kopii, kopia ze starszej wersji.
8. **Test testów.** W kopii zepsuj po jednym miejscu w najważniejszej logice (zmieniony znak, pominięty warunek, zła granica) i uruchom testy. Krótki: 3 usterki w zmienionym kodzie. Pełny: 8–12. Usterka, której nikt nie wykrył, to luka w testach, chyba że zmiana nie wpływa na wynik. Przywróć kod po każdej i na końcu potwierdź, że kopia jest czysta.
9. **Wygląd.** Telefon, tablet i komputer, jasny i ciemny, duży tekst: nic nie wystaje, nie jest ucięte ani nieczytelne. Obejrzyj zrzuty sam. Wzorców nie zmieniaj.
10. **Bezpieczeństwo** (tylko pełny): klucze i prywatne dane w kodzie, znane luki w bibliotekach, izolacja kont, obce adresy w ruchu sieciowym.

Krótki tryb pomija punkty, których zmiana nie dotyczy, i wymienia je w raporcie. Testy przejmujące mysz lub ekran: najpierw pytanie o przerwę, zgodnie ze wspólnymi zasadami.

## Zanim zgłosisz błąd

Powtórz go na czysto najkrótszą drogą i, jeśli widać go na ekranie, zrób zrzut. Sprawdź, czy to nie wina testu, czy błąd był już wcześniej (ta sama próba na poprzedniej wersji) i gdzie jeszcze występuje. Przy niejasnej przyczynie użyj `supermatt:diagnosing-bugs`. Niepotwierdzone wpisz osobno jako podejrzenie. Nieudanego testu nie poprawiaj tylko po to, żeby przeszedł.

## Raport

1. **Wynik:** ✅ PRZESZŁO / 🟡 PRZESZŁO Z LUKAMI (czegoś ważnego nie sprawdzono albo usterka z punktu 8 nie została wykryta) / 🔴 NIE PRZESZŁO (jest potwierdzony błąd).
2. **Błędy** od najważniejszego: co widzi użytkownik, jak to powtórzyć, czym to grozi, czy był wcześniej. Najpierw utrata danych i złe kwoty, na końcu wygląd.
3. **Tabela kroków:** ile sprawdzono i z jakim wynikiem.
4. **Czego nie sprawdzono** i dlaczego, oraz co użytkownik ma sprawdzić na prawdziwym urządzeniu.
5. **Propozycje:** testy warte dodania na stałe (wykryły błąd lub zamykają lukę), a przy błędach pytanie z opcjami, co naprawić.

Bez punktów i procentów „zdrowia”. Podgląd postępu i status dodaj tylko, gdy test był częścią większego zadania. Raport pełnego testu zapisz tam, gdzie projekt trzyma raporty (np. `docs/raporty-testow/`), bez commita. Posprzątaj po sobie: kopie, serwery, bazy testowe.
