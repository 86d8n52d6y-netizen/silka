---
name: porzadki
description: Porządki w aplikacji bez zmiany jej działania – mniej kodu, szybsze działanie, usunięte zbędne pliki, testy i raport linijek. Użyj, gdy użytkownik prosi o porządki, ograniczenie lub optymalizację kodu albo sprawdzenie, czy wszystkie pliki są potrzebne.
---

# Porządki

Cel: mniej kodu i plików, aplikacja działa **tak samo**. Bez nowych funkcji, zmian wyglądu, tekstów i zależności.

1. **Punkt wyjścia.** Czysta gałąź robocza od `main`; cudze niezapisane zmiany zostaw. Uruchom testy i zapisz wynik. Jeśli już teraz nie przechodzą, powiedz o tym przed zmianami. Zapisz miary: liczba linijek kodu, liczba i rozmiar śledzonych plików, rozmiar paczki lub czas kluczowych operacji.
2. **Kod.** Szukaj martwego kodu, powtórzeń, zbędnych warstw, nieużywanych zależności oraz powtarzanych odczytów i obliczeń. Przed usunięciem sprawdź wszystkie użycia, także w testach, skryptach, konfiguracji i nazwach składanych z tekstu.
3. **Nie ruszaj:** walidacji, obsługi błędów, zabezpieczeń, dostępności, migracji, odczytu starych kopii danych, źródeł reguł i treści medycznych. Nie usuwaj ani nie osłabiaj testów działających funkcji.
4. **Pliki.** Sprawdź, co jest czytane na starcie rozmowy i czy każdy plik jest potrzebny. Śledzone w git usuń przez `git rm` (da się odzyskać). Plików nieśledzonych, kopii i danych nie usuwaj: podaj listę i zapytaj raz.
5. **Małe kroki:** jedna porcja, testy, następna. Jeśli zmiana może wpłynąć na działanie, pomiń ją i wpisz do raportu.
6. **Koniec.** Wszystkie testy jak w `CLAUDE.md` projektu, te same miary co na początku.

## Raport

| | Przed | Po | Różnica |
|---|---|---|---|
| Linijki kodu (bez testów) | | | |
| Linijki testów | | | |
| Pliki / rozmiar | | | |
| Szybkość lub rozmiar paczki | | | |

Dalej: linijki dodane i usunięte (`git diff --shortstat`), co usunięto i dlaczego, czego celowo nie ruszono, wynik testów. Szybkość podawaj tylko zmierzoną; bez pomiaru napisz „nie zmierzono”.

Commit, PR i publikacja według zasad projektu, za zgodą użytkownika.
