# PROJECT.md — Checklista realizacji: Kółko i krzyżyk

Plan pracy podzielony na 6 etapów. Zaznaczaj `[x]` po ukończeniu punktu.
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

- [ ] Inicjalizacja projektu React + Vite w `frontend/` (`package.json`, `vite.config.js`, `index.html`, `main.jsx`)
- [ ] `frontend/Dockerfile` (Node LTS, `npm install`, `npm run dev -- --host`)
- [ ] `game/logic.js`: stała `WIN_LINES`
- [ ] `game/logic.js`: `checkWinner(board)` zwracająca zwycięzcę i zwycięską linię
- [ ] `game/logic.js`: `isDraw(board)`
- [ ] `game/ai.js`: `getComputerMove(board)` — krok 1: wygraj, jeśli możesz
- [ ] `game/ai.js`: krok 2: zablokuj wygraną gracza
- [ ] `game/ai.js`: krok 3: losowe wolne pole
- [ ] Ręcznie sprawdzić funkcje na kilku przykładowych planszach (np. w konsoli lub prostym skrypcie)

**Gotowe, gdy:** logika i AI działają bez zależności od Reacta i poprawnie rozpoznają wygraną, remis oraz ruchy blokujące.

---

## Etap 4 — Interfejs użytkownika (React)

- [ ] `App.jsx`: układ dwukolumnowy — plansza po lewej, panel po prawej
- [ ] `App.css`: style planszy, wyszarzenie zablokowanej planszy, podświetlenie zwycięskiej linii, układ responsywny (panel pod planszą na wąskich ekranach)
- [ ] `Square.jsx`: pojedyncze pole (X / O / puste, stan zablokowany)
- [ ] `Board.jsx`: plansza 3×3
- [ ] `PlayerForm.jsx`: pole „Nazwa gracza” + przycisk „Graj”, nieaktywny przy pustej nazwie
- [ ] Status gry w panelu („Twój ruch”, „Komputer myśli…”, „Wygrałeś!”, „Przegrałeś”, „Remis”)
- [ ] Licznik czasu bieżącej partii
- [ ] `GameHistory.jsx`: tabela ostatnich gier (nazwa, wynik, czas, data) — na razie z danymi testowymi
- [ ] Teksty w UI po polsku

**Gotowe, gdy:** wszystkie elementy są widoczne na stronie i wyglądają poprawnie (bez pełnej logiki rozgrywki).

---

## Etap 5 — Rozgrywka i integracja z API

- [ ] Plansza zablokowana na starcie aplikacji
- [ ] „Graj”: czyści planszę, odblokowuje ją, zapisuje czas startu, uruchamia licznik, blokuje pole nazwy
- [ ] Ruch gracza (X): nie można kliknąć zajętego pola
- [ ] Sprawdzanie wyniku po każdym ruchu
- [ ] Ruch komputera (O) po ~400 ms, plansza zablokowana w tym czasie
- [ ] Koniec gry: blokada planszy, podświetlenie zwycięskiej linii, zatrzymanie licznika
- [ ] `api.js`: `saveGame()` i `getGames()` z adresem z `VITE_API_URL`
- [ ] Wysłanie wyniku (`WIN`/`LOSE`/`DRAW`, czas w sekundach) przez `POST /api/games`
- [ ] Pobranie historii przy starcie i odświeżenie jej po każdej partii
- [ ] Przycisk zmienia się na „Zagraj ponownie”, pole nazwy znów edytowalne
- [ ] Obsługa błędu API: komunikat w panelu, gra działa dalej

**Gotowe, gdy:** można rozegrać pełną partię, a jej wynik od razu pojawia się w historii i w bazie.

---

## Etap 6 — Dokumentacja i weryfikacja końcowa

- [ ] `README.md`: opis projektu, wymagania (Docker), kroki uruchomienia (`cp .env.example .env`, `docker compose up --build`), adresy (front, `/docs`), komenda `psql` do podglądu bazy
- [ ] Test na czysto: `docker compose down -v`, potem `docker compose up --build` — wszystkie 3 serwisy wstają bez dodatkowych kroków
- [ ] Rozegrać partię zakończoną wygraną, przegraną i remisem — sprawdzić 3 rekordy w bazie
- [ ] Sprawdzić, że komputer wygrywa, gdy może, i blokuje wygraną gracza
- [ ] Sprawdzić blokadę planszy przed „Graj” i po zakończeniu partii
- [ ] Przejść kryteria akceptacji z `CLAUDE.md` (sekcja 10)
- [ ] Upewnić się, że `.env` nie trafia do repozytorium (`git status`)
- [ ] Podsumowanie zmian + propozycja opisu commita (commit wykonuje użytkownik)

**Gotowe, gdy:** wszystkie kryteria akceptacji są spełnione, a projekt jest gotowy do ręcznego commita.
