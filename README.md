# Flight Booking System

System rezerwacji lotów składający się z backendu w **Spring Boot** oraz frontendu w **React + TypeScript**. Aplikacja obsługuje zarządzanie lotami, pasażerami oraz rezerwacjami miejsc z walidacją dostępności, blokadą operacji po odlocie i powiadomieniami e-mail wypisywanymi do konsoli.

## Demo aplikacji (wideo)
https://drive.google.com/file/d/1jwLXAuNYfJq8iqjgDfeia89KXPVAQgj2/view?usp=sharing

## Główne funkcje

* **Loty (`Flights`):** dodawanie, przeglądanie, edycja oraz usuwanie lotów (z ochroną przed usunięciem lotu posiadającego rezerwacje), filtrowanie po trasie (`origin`, `destination`) oraz osobny endpoint `/api/flights/upcoming` zwracający loty przed odlotem.
* **Rezerwacje (`Bookings`):** tworzenie, podgląd, modyfikacja oraz anulowanie rezerwacji, sprawdzanie czy wybrane miejsce nie jest już zajęte na danym locie oraz blokada anulowania po odlocie samolotu.
* **Pasażerowie (`Passengers`):** dodawanie, odczyt, aktualizacja oraz usuwanie danych pasażerów.
* **Powiadomienia e-mail (`EmailSender` / `ConsoleEmailSender`):** wysyłanie wiadomości przy utworzeniu (`sendBookingConfirmation`), aktualizacji (`sendBookingUpdate`) oraz anulowaniu (`sendBookingCancellation`) rezerwacji — zawierających numer rezerwacji, numer lotu oraz datę wylotu. W obecnej konfiguracji wiadomości są logowane do konsoli.
* **Obsługa błędów i walidacja:** walidacja danych wejściowych oraz spójna obsługa wyjątków domenowych (`ConflictException`, `ResourceNotFoundException`, `InvalidBookingException`).
* **Testy jednostkowe:** testy w JUnit 5 i Mockito obejmujące logikę `BookingService` oraz powiadomienia `ConsoleEmailSender`.

## Struktura projektu

* `backend/` — aplikacja REST API w Spring Boot (kontrolery, serwisy, repozytoria, wyjątki, powiadomienia, testy).
* `frontend/` — interfejs webowy (widoki lotów i rezerwacji, zarządzanie rezerwacjami, zarządzanie pasażerami).

## Jak uruchomić aplikację

### 1. Backend (Spring Boot)

Przejdź do katalogu backendu i uruchom aplikację (domyślnie na porcie `8080`):

```bash
cd backend
./mvnw spring-boot:run
```

*(Na systemie Windows użyj `mvnw.cmd spring-boot:run` lub uruchom klasę główną aplikacji z poziomu IDE).*

Uruchomienie testów jednostkowych:

```bash
./mvnw test
```

### 2. Frontend (React + TypeScript)

W osobnym terminalu przejdź do katalogu frontendu, zainstaluj zależności i uruchom serwer deweloperski:

```bash
cd frontend
npm install
npm run dev
```

Następnie otwórz w przeglądarce adres wyświetlony przez Vite/npm (zwykle `http://localhost:5173`) i upewnij się, że backend działa pod adresem `http://localhost:8080`.
