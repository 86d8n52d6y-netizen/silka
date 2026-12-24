---
name: Siłka
description: Tablica odjazdów dla treningu, zawsze ciemna, ze szkłem na sterowaniu
colors:
  granat-tlo: "#08161f"
  granat-tekst: "#e6f1fa"
  granat-akcent: "#38bdf8"
  granat-na-akcencie: "#06202f"
  granat-przygaszony: "#8ca3b6"
  granat-linia: "#1d3548"
  granat-powierzchnia: "#0f2433"
  granat-tor: "#12384f"
  granat-wypelnienie: "#1f5675"
  granat-dobrze: "#6ee7b7"
  zolty-tlo: "#000000"
  zolty-tekst: "#ffffff"
  zolty-akcent: "#ffd60a"
  zolty-na-akcencie: "#000000"
  zolty-przygaszony: "#b8b8bd"
  zolty-linia: "#2c2c2e"
  zolty-powierzchnia: "#1c1c1e"
  zolty-tor: "#2c2c2e"
  zolty-wypelnienie: "#48484a"
  zolty-dobrze: "#86efac"
typography:
  cel:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "min(4.5rem, 20vw)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  timer:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "min(5rem, 20vw)"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
  tytul:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 700
    lineHeight: 1.15
  tekst:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.35
  drobny:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "0.85rem"
    lineHeight: 1.35
rounded:
  kafel: "20px"
  pigulka: "3rem"
  pasek: "1.5rem"
  dok: "2.5rem"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
components:
  przycisk-serii:
    backgroundColor: "{colors.granat-akcent}"
    textColor: "{colors.granat-na-akcencie}"
    rounded: "{rounded.pigulka}"
    height: "4rem"
  kapsula-przerwy:
    backgroundColor: "{colors.granat-tor}"
    textColor: "{colors.granat-tekst}"
    rounded: "{rounded.pigulka}"
    height: "3.25rem"
  kafel:
    backgroundColor: "{colors.granat-powierzchnia}"
    textColor: "{colors.granat-tekst}"
    rounded: "{rounded.kafel}"
    padding: "1rem"
---

# Design System: Siłka

## Overview

**Creative North Star: „Tablica odjazdów”**

Trening czyta się jak rozkład: co teraz, co za chwilę, która seria. Liczby są duże i stoją na spokojnym tle, a sterowanie unosi się nad nimi jako szkło. Wdrożenie: `src/index.css`, `src/Workout.tsx` (makieta zaakceptowana 2026-12-08).

**Key Characteristics:**

- Zawsze ciemny, bez względu na ustawienie telefonu.
- Dwa motywy do wyboru: **Granat** (domyślny) i **Żółty** (czerń z żółtym).
- Obsługa jednym kciukiem: główne działanie na dole ekranu.
- Duży pierścień od „Zaczynam serię” do końca przerwy; taki sam odlicza rozgrzewkę, od której zaczyna się każdy trening.

## Colors

Każdy motyw ma jeden akcent. Nazwy tokenów różnią się tylko przedrostkiem (`granat-` / `zolty-`); przykłady komponentów używają Granatu.

- **Akcent**: cel serii, pierścień, czas w rozkładzie, przycisk serii, zaznaczony motyw.
- **Tekst i przygaszony**: treść i opisy drugorzędne.
- **Dobrze** (zielony): tylko ocena wyniku, „lepiej” i „utrzymane”, zawsze z ikoną i słowem. Mniej powtórzeń jest przygaszone, ostrzega dopiero spadek ciężaru.
- **Granat**: tło z trzema miękkimi plamami niebieskiego (radialne gradienty), treść w kaflach.
- **Żółty**: czysta czerń bez plam i bez kafli, sekcje rozdzielone jedną linią 2px.

## Typography

Systemowa czcionka iPhone'a, cyfry o stałej szerokości. Wagi 800 tylko dla celu i timera, 700 dla przycisków i wartości, 600 dla etykiet. Rozmiary w `rem`, żeby działał duży tekst z iOS. Cel maleje, gdy jest dłuższy (`102,5 kg × 10`), żeby zawsze był widoczny w całości.

## Layout

Jedna kolumna, marginesy `{spacing.lg}`. Na górze stały szklany pasek zakładek (Trening, Historia, Waga, Redukcja, Plan, Ustawienia); ekrany przesuwa się palcem w lewo i prawo. W treningu pod zakładkami: nazwa treningu, trzy liczby (czas, objętość, serie) z paskiem postępu, nazwa ćwiczenia, pole serii, rozkład następnych ćwiczeń. Na dole stały dok z przyciskiem serii i „Inny wynik”, tylko na zakładce Trening.

## Elevation & Depth

Dwie warstwy: treść i sterowanie ze szkłem (`.glass`: rozmycie 14px, nasycenie 1.7, jasna cienka krawędź, neutralny cień). Szkło jest imitacją Liquid Glass bez efektu soczewki. Przy zwiększonym kontraście i ograniczonej przezroczystości szkło staje się pełnym kolorem. Przy ograniczonym ruchu nie ma animacji.

## Shapes

Przyciski to pigułki, kafle mają `{rounded.kafel}`, pierścień i jego tarcza to koła. Cele dotyku min. 44px, także listy wyboru (własna strzałka, bo systemowa lista w Safari jest niższa).

## Components

### Przycisk serii i kapsuła przerwy

Jeden element w trzech stanach: **Zaczynam serię** → **Seria zrobiona** → **Pomiń przerwę**. W przerwie zmienia się w niższą kapsułę, której wypełnienie ubywa razem z czasem.

### Pole serii i pierścień

- Gotowość: „Seria 2 z 3 · RIR 2”, duży cel `kg × powtórzenia`, przed pierwszą serią wybór „Zostaw / Dołóż”, pod nim tabela „Seria / Ostatnio / Dziś” z zaznaczoną bieżącą serią.
- Seria: pierścień ze szklaną tarczą, w środku cel i czas serii; jedno okrążenie to minuta.
- Przerwa: pierścień ubywa, w środku odliczanie i następna seria.

Czas liczony od znacznika zegara, więc nie gubi się po uśpieniu ekranu.

### Liczby, ocena i porównanie

- **Liczby** (`Figures`): wartość `tytul` nad opisem `drobny`, do trzech w rzędzie; przy dużym tekście schodzą do nowego wiersza.
- **Ocena** (`Trend`): ikona strzałki albo znaku równości i słowo lub procent.
- **Podsumowanie** (`Summary`): liczby, nowe rekordy, lista ćwiczeń z oceną; to samo na końcu treningu i w Historii.

### Kafle statystyk i wykres

Kafle są przełącznikami: wybrany ma ramkę i lekkie tło akcentu, a wykres pokazuje jego miarę. Wykres ma wypełnienie gasnące ku osi i jeden punkt; tapnięcie gdziekolwiek wybiera najbliższy trening. Okres: 30 dni, 90 dni, wszystko.

### Rozkład

Tabela „Kiedy / Następne / Seria”; czas w kolorze akcentu. Pod nazwą ćwiczenia pigułka „Zrób teraz”, na wypadek zajętej maszyny; nie ma jej ćwiczenie, które już trwa.

### Zakładki

Sześć pigułek w szklanym pasku, wybrana w kolorze akcentu; przy dużym tekście pasek przewija się w bok.

### Przełącznik motywu

Dwa przyciski w pigułce w zakładce Ustawienia, wybór zapamiętany.

### „Inny wynik”

Rozwija w doku przyciski −/+ dla kg i powtórzeń. Treść gaśnie pod dokiem, żeby nie prześwitywała przez szkło.

## Do's and Don'ts

### Do:

- **Do** trzymać jeden akcent na motyw i jeden komponent szkła.
- **Do** sprawdzać zrzutami oba motywy i duży tekst (zamiast pary jasny/ciemny).
- **Do** pokazywać cel serii jako największy element; w przerwie jego miejsce zajmuje timer.

### Don't:

- **Don't** dodawać trybu jasnego.
- **Don't** kłaść szkła na tabeli rozkładu ani na celu w stanie gotowości.
- **Don't** używać kolorowych poświat zamiast cieni.
