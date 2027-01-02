---
name: cofnij
description: Przywraca poprzednią działającą wersję aplikacji bez kasowania danych i historii. Użyj, gdy po wdrożeniu coś nie działa albo użytkownik chce wrócić do poprzedniej wersji.
---

# Cofnięcie wersji

Cofa się kod, nigdy dane. Najpierw pokaż i zapytaj, potem działaj.

1. **Ustal wersje.** Która działa teraz, kiedy ją wdrożono, która była poprzednia (`git log --first-parent main`, historia publikacji). Ustal, która zmiana wywołała problem: nie musi być ostatnia. Cofasz tylko ją, późniejsze dobre zmiany zostają. Gdy problem był już przed wdrożeniami, powiedz to, bo cofnięcie nie pomoże.
2. **Sprawdź dane.** Czy wycofywana zmiana zmieniła budowę danych:
   - baza na serwerze: nowa migracja. Migracji nie cofaj. Cofnij kod tylko, gdy stary kod działa z nową bazą;
   - dane w przeglądarce lub telefonie: podniesiona wersja IndexedDB. Stara aplikacja ich **nie otworzy**;
   - aplikacja na Macu: zmieniony model danych. Stara aplikacja może ich nie otworzyć.

   Jeśli stara wersja nie odczyta danych, **nie cofaj całości**. Znajdź przyczynę błędu i w kroku 3 daj do wyboru: szybka poprawka nowej wersji (zwykle najlepsza) albo wycofanie samej funkcji z zostawieniem nowej budowy danych. Do czasu odpowiedzi niczego nie zmieniaj w projekcie ani na stronie; próby rób na kopii w osobnym folderze. Nie przywracaj kopii bazy bez osobnej zgody: znikłyby wpisy dodane po jej zrobieniu.
3. **Zapytaj raz**, z opcjami: co zniknie, co zostanie, czy dane są bezpieczne. Rekomendowana opcja pierwsza. Wybór to zgoda na cały pakiet razem z publikacją. Nie pytaj tylko wtedy, gdy użytkownik z góry zgodził się także na publikację, a dane są bezpieczne; samo „cofnij” to jeszcze nie ta zgoda.
4. **Cofnij nowym zapisem:** gałąź od `main`, `git revert` (dla scalenia `git revert -m 1 <commit>`), testy, PR, krok „Przed scaleniem” z komendy `wdroz`, scalenie. Nigdy `git reset --hard` na `main` ani wymuszony push. Gdy winnych scaleń jest kilka, cofaj je od najnowszego. Dodaj test, który wykryłby zgłoszony błąd.
5. **Opublikuj** według wiersza „Publikacja” w `CLAUDE.md` projektu. Aplikacja na Macu: najpierw zamknij ją zwykłym wyjściem.
6. **Dowód i próba** jak w krokach „Dowód” i „Próba” komendy `wdroz`.
7. **Raport:** jaka wersja działa, **które dane zapisane przez złą wersję zostały błędne** (cofnięcie ich nie naprawia; napisz, jak je znaleźć; ich poprawienie wpisz w podglądzie jako „Czeka na mnie”, nie zmienia koloru statusu), co czeka na poprawkę i że wycofaną zmianę można przywrócić (revert tego revertu). Na końcu podgląd postępu i status.
