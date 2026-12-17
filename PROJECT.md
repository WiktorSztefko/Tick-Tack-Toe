# PROJECT.md — Checklista realizacji: Kółko i krzyżyk

Plan pracy podzielony na 7 etapów. Zaznaczaj `[x]` po ukończeniu punktu.
Szczegóły wymagań: zob. `CLAUDE.md`. Commity wykonuje użytkownik ręcznie, najlepiej po zakończeniu każdego etapu.

---

## Etap 1 — Fundamenty projektu i Docker

- [x] Utworzyć strukturę katalogów `backend/` i `frontend/` zgodnie z `CLAUDE.md` (sekcja 4)
- [x] Dodać `.gitignore` (`node_modules`, `__pycache__`, `.env`, `dist`, `*.pyc`, `venv/`, `.DS_Store`)
- [x] Dodać `.dockerignore` w `backend/` (`venv/`, `__pycache__`) i `frontend/` (`node_modules`, `dist`)
- [x] Dodać `.env.example` z domyślnymi wartościami (`POSTGRES_*`, `DATABASE_URL`, `CORS_ORIGINS`, `VITE_API_URL`)
- [x] Przygotować `docker-compose.yml` z serwisem `db` (`postgres:16-alpine`, port 5432, wolumen `pgdata`)
- [x] Dodać healthcheck `pg_isready` dla `db`
- [x] Dodać szkielety serwisów `backend` i `frontend` w compose (porty 8000 i 5173, wolumeny z kodem)
- [x] Sprawdzić: `docker compose up db` — baza wstaje i ma status `healthy`

**Gotowe, gdy:** Postgres działa w Dockerze i da się połączyć przez `docker compose exec db psql -U ttt -d tictactoe`.

---

## Etap 2 — Backend (FastAPI + PostgreSQL)
- [x] Utworzenie lokalnego środowiska `backend/venv/` (ignorowane przez git i Dockera) — lokalnie Python 3.10 (tylko dla edytora), w Dockerze 3.12
- [x] `backend/requirements.txt`: `fastapi`, `uvicorn[standard]`, `sqlalchemy`, `psycopg[binary]`, `pydantic`
- [x] `backend/Dockerfile` (Python 3.12-slim, instalacja zależności, uvicorn z `--reload`)
- [x] `database.py`: engine z `DATABASE_URL`, `SessionLocal`, `Base`, `get_db`
- [x] `models.py`: model ORM `Game` (`id`, `username`, `result`, `duration_seconds`, `played_at`) + `CHECK` na `result` i `duration_seconds >= 0`
- [x] `schemas.py`: `GameCreate` (walidacja: `username` 1–50 znaków po `strip()`, `result` jako `Literal["WIN","LOSE","DRAW"]`, `duration_seconds >= 0`) oraz `GameOut`
- [x] `repositories/game_repository.py`: `GameRepository` — `add()`, `list_recent(limit)` (ORM, sortowanie malejąco po `played_at`)
- [x] `services/game_service.py`: `GameService` — `create_game()`, `get_recent_games(limit)` (domyślnie 10, max 100)
- [x] Zależności `Depends`: `get_db` → `get_game_repository` → `get_game_service`
- [x] `main.py`: `create_all` przy starcie, CORS z `CORS_ORIGINS`, cienkie endpointy korzystające z serwisu
- [x] Endpoint `GET /api/health`
- [x] Endpoint `POST /api/games` (odpowiedź 201 + zapisany rekord)
- [x] Endpoint `GET /api/games?limit=10` (sortowanie malejąco po `played_at`, max 100)
- [x] `depends_on: db: condition: service_healthy` w compose (zrobione w Etapie 1)
- [x] Sprawdzić w Swaggerze (`/docs`): zapis i odczyt gry, odrzucenie błędnych danych (422)

**Gotowe, gdy:** API zapisuje i zwraca gry, a rekordy są widoczne w bazie przez `psql`.

---

## Etap 3 — Logika gry i AI (czysty JavaScript)

- [x] Inicjalizacja projektu React + Vite w `frontend/` (`package.json`, `vite.config.js`, `index.html`, `main.jsx`, tymczasowy `App.jsx`), `package-lock.json`
- [x] `frontend/Dockerfile` (Node 24 LTS, `npm ci`, `npm run dev -- --host`)
- [x] `game/logic.js`: stała `WIN_LINES`
- [x] `game/logic.js`: `checkWinner(board)` zwracająca zwycięzcę i zwycięską linię
- [x] `game/logic.js`: `isDraw(board)`
- [x] `game/ai.js`: `getComputerMove(board)` — krok 1: wygraj, jeśli możesz
- [x] `game/ai.js`: krok 2: zablokuj wygraną gracza
- [x] `game/ai.js`: krok 3: losowe wolne pole
- [x] Ręcznie sprawdzić funkcje na kilku przykładowych planszach (np. w konsoli lub prostym skrypcie)

**Gotowe, gdy:** logika i AI działają bez zależności od Reacta i poprawnie rozpoznają wygraną, remis oraz ruchy blokujące.

---

## Etap 4 — Interfejs użytkownika (React)

- [x] `App.jsx`: układ dwukolumnowy — plansza po lewej, panel po prawej
- [x] `App.css`: style planszy, wyszarzenie zablokowanej planszy, podświetlenie zwycięskiej linii, układ responsywny (panel pod planszą na wąskich ekranach)
- [x] `Square.jsx`: pojedyncze pole (X / O / puste, stan zablokowany)
- [x] `Board.jsx`: plansza 3×3
- [x] `PlayerForm.jsx`: pole „Nazwa gracza” + przycisk „Graj”, nieaktywny przy pustej nazwie
- [x] Status gry w panelu („Twój ruch”, „Komputer myśli…”, „Wygrałeś!”, „Przegrałeś”, „Remis”)
- [x] Licznik czasu bieżącej partii
- [x] `GameHistory.jsx`: tabela ostatnich gier (nazwa, wynik, czas, data) — dane demo zastąpione danymi z API (patrz Etap 5)
- [x] Teksty w UI po polsku

**Gotowe, gdy:** wszystkie elementy są widoczne na stronie i wyglądają poprawnie (bez pełnej logiki rozgrywki).

---

## Etap 5 — Rozgrywka i integracja z API

- [x] Plansza zablokowana na starcie aplikacji (pusta plansza, status startowy, licznik 00:00)
- [x] „Graj”: czyści planszę, odblokowuje ją, zapisuje czas startu, uruchamia licznik, blokuje pole nazwy
- [x] Ruch gracza (X): nie można kliknąć zajętego pola
- [x] Sprawdzanie wyniku po każdym ruchu
- [x] Ruch komputera (O) po ~400 ms, plansza zablokowana w tym czasie
- [x] Koniec gry: blokada planszy, podświetlenie zwycięskiej linii, zatrzymanie licznika
- [x] `api.js`: `getGames()` z adresem z `VITE_API_URL`
- [x] `api.js`: `saveGame()`
- [x] Wysłanie wyniku (`WIN`/`LOSE`/`DRAW`, czas w sekundach) przez `POST /api/games`
- [x] Pobranie historii przy starcie (z bazy, bez danych na sztywno)
- [x] Odświeżenie historii po każdej partii
- [x] Historia w panelu ograniczona do 5 ostatnich gier (`HISTORY_LIMIT` w `App.jsx`)
- [x] Przycisk zmienia się na „Zagraj ponownie”, pole nazwy znów edytowalne
- [x] Obsługa błędu API: komunikat w panelu, gra działa dalej

**Gotowe, gdy:** można rozegrać pełną partię, a jej wynik od razu pojawia się w historii i w bazie.

---

## Etap 6 — Galaktyczny wygląd (Tailwind CSS)

Motyw: **kosmiczne / galaktyczne kółko i krzyżyk** — ciemne tło, neonowe kolory, poświata (glow).
Zmienia się tylko wygląd — logika gry, API i teksty komunikatów zostają bez zmian.

**Konfiguracja**
- [x] Instalacja Tailwind CSS (`tailwindcss` + `@tailwindcss/vite`) i podpięcie pluginu w `vite.config.js`
- [x] `src/index.css`: `@import "tailwindcss"` + motyw w `@theme` (kolory neonowe, tło kosmosu, cienie glow, animacje)
- [x] Usunięcie `App.css` — style przeniesione do klas Tailwind w komponentach
- [x] Przebudowa obrazu frontendu z odświeżeniem wolumenu `node_modules` (`docker compose up --build -V frontend`)

**Paleta i tło**
- [x] Tło: głęboki granat/fiolet z mgławicą (gradienty radialne) i warstwą gwiazd, lekko migoczących
- [x] Neonowe kolory: X — cyjan, O — magenta, wygrana — neonowa zieleń, przegrana — neonowy róż/czerwień, remis — fiolet
- [x] Tytuł z neonową poświatą (np. „Galaktyczne kółko i krzyżyk”)

**Plansza**
- [x] Plansza jako „szklany” panel (półprzezroczystość, `backdrop-blur`) z neonową ramką
- [x] X i O świecące (`drop-shadow` / `text-shadow` w kolorze znaku), animacja pojawienia się znaku
- [x] Hover na wolnym polu: delikatna poświata
- [x] Zablokowana plansza: przygaszona i nieklikalna (nadal czytelnie „wyłączona”)
- [x] Zwycięska linia: pulsujący neonowy glow

**Panel boczny**
- [x] Panel w stylu „szkła” z neonową krawędzią
- [x] Pole nazwy i przycisk „Graj” / „Zagraj ponownie” w neonowym stylu (focus i hover z poświatą, czytelny stan nieaktywny)
- [x] Status gry w kolorze zależnym od stanu; „Komputer myśli…” z pulsowaniem
- [x] Licznik czasu w stylu wyświetlacza (czcionka monospace, neon)
- [x] Tabela historii na ciemnym tle, neonowe etykiety wyników
- [x] Komunikaty o błędach API w neonowo-czerwonym stylu

**Jakość**
- [x] Układ responsywny zachowany (panel pod planszą na wąskich ekranach)
- [x] Czytelny kontrast tekstu na ciemnym tle
- [x] `prefers-reduced-motion`: wyłączenie animacji dla osób, które tego potrzebują
- [x] Rozgrywka działa jak przed zmianą (ponowny test pełnej partii, wygranej, przegranej, remisu i błędów API)

**Gotowe, gdy:** gra ma spójny, ciemny, neonowy „kosmiczny” wygląd zbudowany na Tailwind CSS, a cała funkcjonalność z Etapu 5 działa bez zmian.

---

## Etap 7 — Dokumentacja i weryfikacja końcowa

- [x] `README.md`: opis projektu, wymagania (Docker), kroki uruchomienia (`cp .env.example .env`, `docker compose up --build`), adresy (front, `/docs`), komenda `psql` do podglądu bazy
- [x] Test na czysto: `docker compose down -v`, potem `docker compose up --build` — wszystkie 3 serwisy wstają bez dodatkowych kroków (wykonany na kopii repo jako osobny projekt Dockera, żeby nie kasować zapisanych gier; build bez cache, start ok. 26 s)
- [x] Brak `.env`: `docker compose` zatrzymuje się z czytelnym komunikatem (`${ZMIENNA:?...}` w `docker-compose.yml`)
- [x] Backend: lint `ruff` bez uwag, zależności FastAPI w stylu `Annotated[..., Depends()]`
- [x] Rozegrać partię zakończoną wygraną, przegraną i remisem — sprawdzić 3 rekordy w bazie
- [x] Sprawdzić, że komputer wygrywa, gdy może, i blokuje wygraną gracza
- [x] Sprawdzić blokadę planszy przed „Graj” i po zakończeniu partii
- [x] Przejść kryteria akceptacji z `CLAUDE.md` (sekcja 10)
- [x] Upewnić się, że `.env` nie trafia do repozytorium (`git status`)
- [x] Podsumowanie zmian + propozycja opisu commita (commit wykonuje użytkownik)

**Gotowe, gdy:** wszystkie kryteria akceptacji są spełnione, a projekt jest gotowy do ręcznego commita.
