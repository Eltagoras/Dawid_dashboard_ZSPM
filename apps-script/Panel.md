# Panel wychowawcy ZSPM

## Aktualizacja tablicy ogłoszeń

1. Otwórz prywatny arkusz kont. W górnym menu, pomiędzy „Gemini” i „Pomoc”, wybierz **Rozszerzenia → Apps Script**.
2. W edytorze sprawdź nazwę projektu **Logowanie Dashboard ZSPM** i kliknij **Kod.gs** na lewym pasku.
3. Skopiuj całą treść [Konta.gs](Konta.gs). Kliknij w obszar z kodem, naciśnij **Ctrl+A**, potem **Ctrl+V** i **Ctrl+S**.
4. U góry po prawej wybierz niebieskie **Wdróż → Zarządzaj wdrożeniami**. Z lewej wybierz aktywną aplikację internetową. Po prawej kliknij ołówek.
5. W polu **Wersja** wybierz **Nowa wersja**. Na dole po prawej kliknij **Wdróż**, potem **Gotowe**. Zachowaj istniejący adres zakończony na /exec. Nie zmieniaj dostępu do arkusza i nie uruchamiaj ponownie startDashboard.
6. W GitHub Desktop wybierz repozytorium dashboardu. U góry kliknij **Push origin**. W Lovable otwórz projekt, sprawdź podgląd po synchronizacji i wybierz **Publish → Update**. Na opublikowanej stronie naciśnij **Ctrl+F5** i zaloguj się ponownie.

## Konta i odbiorcy

- Nowe konto wychowawcy tworzy administrator w zakładce **Konta**. W wolnym wierszu w kolumnie A wpisz unikalny login, w B nazwę. Zaznacz login i wybierz **Dashboard → Nadaj lub zmień hasło zaznaczonego konta**. Zachowaj wygenerowane hasło w menedżerze haseł. Kolumna D identyfikuje osobę. Nie kopiuj jej z innego wiersza.
- Każde aktywne konto wychowawcy może publikować. Wybierz **Wychowawca → Narzędzia → Ogłoszenia**. Po publikacji dla klasy rozwiń **Kod dostępu** pod wpisem i przekaż go właściwej grupie bezpiecznym kanałem, np. dziennikiem. Dla tej samej grupy używaj jednego oznaczenia klasy, najlepiej z rokiem szkolnym.
- Odbiorcy wybierają na górze **Tablica ogłoszeń**, wpisują kod i klikają **Otwórz grupę**. Kod jest wspólny dla wpisów danego wychowawcy, klasy i typu odbiorcy. **Zmień kod grupy** unieważnia stary kod dla całej grupy. Każdy posiadacz kodu może odczytać wszystkie jej wpisy. Kod nie potwierdza tożsamości. Nie publikuj informacji o konkretnych uczniach.
- **Wszyscy** oznacza publiczną stronę. **Tylko ja** zapisuje wpis lokalnie, dostępny po odblokowaniu w Narzędziach. Pozostałe wpisy są zapisywane we właściwościach projektu Apps Script. Administratorzy skryptu mają do nich dostęp. Limit to 40 wpisów na wychowawcę i 120 łącznie. Starsze wpisy usuwaj ręcznie.
- Kalendarz, prywatne wpisy, checklisty i notatki zapisują się w zaszyfrowanej pamięci przeglądarki. Użyj funkcji kopii zapasowej, jeśli chcesz je przenieść. Dane z importu są tymczasowe. Zamknięcie, odświeżenie lub wyjście z panelu kończy analizę. Stare zapisy zachowano bez automatycznego otwierania. Dokumenty pobrane na dysk pozostają na nim.

## Klasyfikacja i raporty

1. Pod kalendarzem kliknij **Wczytaj pliki**. Wybierz jeden Excel klasyfikacji i opcjonalnie oryginalne PDF-y frekwencji. Możesz dołożyć je później. Inne eksporty mają zakładkę **Pozostałe zestawienia**.
2. **Sprawdź nazwiska** pozwala poprawić nazwiska wieloczłonowe. Korekta obowiązuje do końca analizy. Przed zmianą klasy kliknij **Wyczyść analizę**.
3. Rozwiń pomarańczowy **Alert**. Pusta komórka nie oznacza nieklasyfikowania. Niektóre przedmioty dotyczą tylko części uczniów lub innego okresu.
4. W zakładce **Uczniowie** filtruj i sortuj wyniki. W PDF-ach wybierasz pełny okres konkretnego pliku. Zestawienia zbiorcze nie zawierają dat każdej lekcji.
5. Na dole pierwszej zakładki kliknij **Drukuj raport · podgląd protokołu**. Uzupełnij datę rady, stan klasy według płci, ruch uczniów i uwagi. Wpisz 0, jeśli nikt nie ubył ani nie przybył. Sprawdź dane i wybierz **Pobierz PDF** albo **Word (.docx)**. Eksport obejmuje całą klasę. Dokumentów z nazwiskami nie umieszczaj w repozytorium.
