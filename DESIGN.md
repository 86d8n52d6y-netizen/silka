---
name: Siłka
description: Pierścienie i sztanga na czerni; jeden kolor na jedną miarę
colors:
  tlo: "#000000"
  tekst: "#ffffff"
  przygaszony: "#a5a5ad"
  kafel: "#1c1c1f"
  kafel-wyzej: "#2b2b2f"
  linia: "#37373c"
  akcent: "#c6f432"
  na-akcencie: "#0c1000"
  akcent-tlo: "#33401a"
  biezaca-seria: "#3a4512"
  serie: "#c6f432"
  objetosc: "#4fe3e3"
  czas: "#ffd60a"
  ciezar: "#ff9a3d"
  waga: "#63bdff"
  bieg: "#ff7ab2"
  boks: "#b69cff"
  uwaga: "#ffb340"
  trening-a: "#ff6b4d"
  trening-b: "#5aa2ff"
  trening-awaryjny: "#3fd99a"
typography:
  liczba-w-pierscieniu:
    fontFamily: "ui-rounded, system-ui, sans-serif"
    fontSize: "min(24cqi, 70cqi / długość)"
    fontWeight: 700
    lineHeight: 1
  liczba:
    fontFamily: "ui-rounded, system-ui, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 600
  tytul:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    letterSpacing: "-0.02em"
  tytul-kafla:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 700
  tekst:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.35
  drobny:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "0.85rem"
rounded:
  kafel: "1.9rem"
  kafel-maly: "1.3rem"
  przycisk: "1.4rem"
  glowny: "2rem"
spacing:
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1.2rem"
components:
  przycisk-glowny:
    backgroundColor: "{colors.akcent}"
    textColor: "{colors.na-akcencie}"
    rounded: "{rounded.glowny}"
    height: "4rem"
  przycisk:
    backgroundColor: "{colors.akcent-tlo}"
    textColor: "{colors.akcent}"
    rounded: "{rounded.przycisk}"
    height: "44px"
  kafel:
    backgroundColor: "{colors.kafel}"
    textColor: "{colors.tekst}"
    rounded: "{rounded.kafel}"
    padding: "1.1rem 1.2rem"
---

# Design System: Siłka

## Overview

**Creative North Star: „Pierścienie”**

Czarny ekran, duże zaokrąglone kafle i mocne kolory, z których każdy coś znaczy. Serię i przerwę pokazuje pierścień, a zrobioną pracę sztanga. Wybrane przez użytkownika 2026-12-24 z trzech makiet, na wzór Apple Fitness; zastępuje „Tablicę odjazdów” z motywami Granat i Żółty. Wdrożenie: `src/index.css`, `src/ui.tsx`, `src/Pic.tsx`.

**Key Characteristics:**

- Zawsze ciemny, jeden zestaw kolorów.
- Kolor to miara: ta sama liczba ma ten sam kolor na każdym ekranie.
- Obsługa jednym kciukiem: menu i główny przycisk na dole.

## Colors

- **Miary**: serie limonkowe, objętość turkusowa, czas żółty, ciężar i 1RM pomarańczowe, waga błękitna, bieg różowy, boks fioletowy.
- **Treningi**: A czerwono-pomarańczowy, B niebieski, awaryjny zielony. Ten sam kolor ma kafel startu, talerze na sztandze i litera w Historii.
- **Akcent** (limonkowy): przyciski, wybrana zakładka, wybrana opcja, ocena „lepiej” i „utrzymane”. Mniej powtórzeń jest przygaszone, ostrzega dopiero spadek ciężaru.
- **Stany treningu**: rozgrzewka żółta, seria pomarańczowa, przerwa turkusowa.
- Gradienty tylko na kaflach startu i na kaflu rekordów, dość ciemne dla białego tekstu.

## Typography

Systemowa czcionka iPhone'a; liczby w odmianie zaokrąglonej (`ui-rounded`), o stałej szerokości cyfr. Rozmiary w `rem`, żeby działał duży tekst z iOS; tekst w pierścieniu rośnie razem z pierścieniem. Ciężar maleje, gdy jest dłuższy (`102,5`), żeby zawsze był widoczny w całości.

## Layout

Jedna kolumna, marginesy 1rem, kafle co `{spacing.md}`, małe kafle po dwa w rzędzie (przy dużym tekście jeden pod drugim). Na dole pływające menu z czterema zakładkami: Trening, Historia, Waga (razem z redukcją i masą), Plan. Ustawienia otwiera ikona w prawym górnym rogu. Ekrany przesuwa się palcem. W trakcie treningu menu chowa się za okrągłym przyciskiem obok głównego.

## Elevation & Depth

Treść leży płasko na czerni. Unosi się tylko sterowanie: szklane menu (`.glass`: rozmycie 22px, cienka jasna krawędź, neutralny cień) i pełny, nieprzezroczysty panel poprawki. Treść gaśnie pod sterowaniem. Przy zwiększonym kontraście i ograniczonej przezroczystości szkło staje się pełnym kolorem, przy ograniczonym ruchu nie ma animacji.

## Shapes

Kafle `{rounded.kafel}`, małe kafle `{rounded.kafel-maly}`, przyciski jako pigułki, ikony i piktogramy w kołach. Cele dotyku min. 44px, także listy wyboru (własna strzałka, bo systemowa lista w Safari jest niższa).

## Components

### Pierścień

- Gotowość i seria (`SetRing`): tyle części, ile serii ma ćwiczenie; zrobione limonkowe, bieżąca pomarańczowa. W środku ciężar i powtórzenia.
- Rozgrzewka i przerwa (`Ring`): ubywa razem z czasem, w środku odliczanie i następna seria.

Czas liczony od znacznika zegara, więc nie gubi się po uśpieniu ekranu.

### Sztanga

`Barbell`: talerz to ćwiczenie, każda jego część to seria. Na starcie lewa strona to pierwszy trening tygodnia, prawa drugi; w podsumowaniu obie strony to ten sam trening. Zastąpiła trzy pierścienie jeden w drugim (prośba użytkownika 2026-12-24).

### Kalendarz

Osobny kafel `.month` na ekranie Trening, pod „Ten tydzień”: cały miesiąc od poniedziałku, strzałki zmieniają miesiąc, dziś na jaśniejszym tle. Kółko z literą to trening, z ikoną bieg albo boks; wypełnione = zrobione, sama obwódka = zaplanowane. Tapnięcie dnia otwiera pod spodem jego treningi i dopisywanie biegu lub boksu. Forma kalendarza na prośbę użytkownika (2026-12-24).

### Kafle serii i poprawka

Każdy kafel jest przyciskiem: zrobiona seria do poprawienia, bieżąca i przyszła do zaplanowania. Panel z kg, powtórzeniami i RIR otwiera się nad głównym przyciskiem i zapisuje od razu. „Inny wynik” otwiera bieżącą serię, a „Popraw” w przerwie ostatnią zapisaną.

### Główny przycisk

Jeden element w trzech stanach: **Zaczynam serię** (limonkowy) → **Seria zrobiona** (pomarańczowy) → **Pomiń przerwę** (turkusowe wypełnienie ubywa z czasem).

### Piktogramy

`Pic`: postać z jednej kreski, osobna dla ćwiczeń z planu, a dla pozostałych według głównego mięśnia. Zawsze obok nazwy, nigdy zamiast niej.

### Liczby, ocena i słupki

- **Liczby** (`Figures`): wartość w kolorze miary nad opisem.
- **Ocena** (`Trend`): strzałka albo znak równości i słowo lub procent.
- **Wykres** (`Chart`): słupek to jeden trening albo tydzień, oś z liczbami, tapnięcie wybiera najbliższy.

## Do's and Don'ts

### Do:

- **Do** używać koloru miary zgodnie z tabelą; nowa miara to nowy kolor.
- **Do** sprawdzać zrzutami zwykły i duży tekst oraz szerokość 360 px.
- **Do** pokazywać cel serii jako największy element; w przerwie jego miejsce zajmuje timer.

### Don't:

- **Don't** dodawać trybu jasnego ani drugiego motywu bez prośby użytkownika.
- **Don't** pokazywać wyniku samym kolorem: zawsze jest przy nim liczba, słowo albo ikona.
- **Don't** używać zdjęć ani cudzych znaków: aplikacja działa bez internetu, a repo jest publiczne.
