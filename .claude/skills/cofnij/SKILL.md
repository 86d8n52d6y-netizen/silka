---
name: cofnij
description: Przywraca poprzednią działającą wersję aplikacji bez kasowania danych i historii. Użyj, gdy po wdrożeniu coś nie działa albo użytkownik chce wrócić do poprzedniej wersji.
---

# Cofnięcie wersji

Cofa się kod, nigdy dane. Najpierw pokaż i zapytaj, potem działaj.

1. **Ustal wersje.** Która działa teraz, kiedy ją wdrożono, która była poprzednia (`git log --first-parent main`, historia publikacji). Sprawdź, czy problem naprawdę zaczął się od ostatniej wersji; jeśli nie, powiedz to, bo cofnięcie nie pomoże.
2. **Sprawdź dane.** Czy wycofywana zmiana zmieniła budowę danych:
   - baza na serwerze: nowa migracja. Migracji nie cofaj. Cofnij kod tylko, gdy stary kod działa z nową bazą;
   - dane w przeglądarce lub telefonie: podniesiona wersja IndexedDB. Stara aplikacja ich **nie otworzy**;
   - aplikacja na Macu: zmieniony model danych. Stara aplikacja może ich nie otworzyć.

   Jeśli stara wersja nie odczyta danych, **nie cofaj**. Zaproponuj szybką poprawkę nowej wersji. Nie przywracaj kopii bazy bez osobnej zgody: znikłyby wpisy dodane po jej zrobieniu.
3. **Zapytaj raz**, z opcjami: co zniknie, co zostanie, czy dane są bezpieczne. Rekomendowana opcja pierwsza.
4. **Cofnij nowym zapisem:** gałąź od `main`, `git revert` (dla scalenia `git revert -m 1 <commit>`), testy, PR, scalenie. Nigdy `git reset --hard` na `main` ani wymuszony push. Kilka scaleń cofaj od najnowszego.
5. **Opublikuj** według wiersza „Publikacja” w `CLAUDE.md` projektu. Aplikacja na Macu: najpierw zamknij ją zwykłym wyjściem.
6. **Próba po wdrożeniu** jak w komendzie `wdroz`. Dopiero potem szukaj przyczyny błędu.
7. **Raport:** jaka wersja działa, co czeka na poprawkę i że wycofaną zmianę można przywrócić (revert tego revertu). Na końcu podgląd postępu i status.
