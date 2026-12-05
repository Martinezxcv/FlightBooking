# Flight Booking System

System rezerwacji lotów składający się z backendu w **Spring Boot** oraz frontendu w **React + TypeScript**. Aplikacja obsługuje zarządzanie lotami, pasażerami oraz rezerwacjami miejsc z walidacją dostępności, blokadą operacji po odlocie i powiadomieniami e-mail wypisywanymi do konsoli.

## Demo aplikacji (wideo)

[Obejrzyj nagranie demo na Google Drive](https://drive.google.com/file/d/1hCo0gSB3k88RCfkBJfw8E6L-pjvxUEL0/view?usp=sharing)

## Wymagania środowiskowe

- **JDK 25** — wymagane lokalnie do kompilacji i uruchomienia backendu (biblioteki Mavena pobierają się automatycznie przez `./mvnw`).
- **Node.js** — wymagane lokalnie do uruchomienia frontendu (pakiety instaluje `npm install`).

## Stos technologiczny

- **Backend:** Java 25, Spring Boot, Spring Data JPA, H2 Database (in-memory, konsola dostępna pod `/h2-console`), Lombok, Maven Wrapper
- **Frontend:** React, TypeScript, Vite
- **Testy:** JUnit 5, Mockito, Spring Boot Test (`@WebMvcTest`, `@DataJpaTest`, `@SpringBootTest`)

## Główne funkcje

- **Loty (Flights):** dodawanie, przeglądanie, edycja oraz usuwanie lotów (z ochroną przed usunięciem lotu posiadającego rezerwacje), filtrowanie po trasie (`origin`, `destination`), automatyczne wyliczanie godziny przylotu na podstawie czasu trwania lotu oraz osobny endpoint `/api/flights/upcoming` zwracający loty przed odlotem.
- **Rezerwacje (Bookings):** tworzenie, podgląd, modyfikacja oraz anulowanie rezerwacji, sprawdzanie czy wybrane miejsce nie jest już zajęte na danym locie oraz blokada anulowania po odlocie samolotu.
- **Pasażerowie (Passengers):** dodawanie, odczyt, aktualizacja oraz usuwanie danych pasażerów.
- **Powiadomienia e-mail (`EmailSender` / `ConsoleEmailSender`):** wysyłanie wiadomości przy utworzeniu (`sendBookingConfirmation`), aktualizacji (`sendBookingUpdate`) oraz anulowaniu (`sendBookingCancellation`) rezerwacji — zawierających numer rezerwacji, numer lotu oraz datę wylotu. W obecnej konfiguracji wiadomości są logowane do konsoli.
- **Obsługa błędów i walidacja:** walidacja danych wejściowych oraz spójna obsługa wyjątków domenowych (`ConflictException`, `ResourceNotFoundException`, `InvalidBookingException`).
- **Testy automatyczne:** zestaw testów jednostkowych i integracyjnych obejmujących serwisy, kontrolery REST, warstwę repozytoriów oraz powiadomienia.

## Struktura projektu

- `backend/` — aplikacja REST API w Spring Boot (kontrolery, serwisy, repozytoria, wyjątki, powiadomienia, testy).
- `frontend/` — interfejs webowy (wyszukiwanie i podgląd lotów, zarządzanie rezerwacjami, zarządzanie pasażerami).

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
