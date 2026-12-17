# CLAUDE.md — Kółko i krzyżyk (React + FastAPI + PostgreSQL)

Instrukcje dla agenta (Claude Code) pracującego nad tym projektem. Czytaj w całości przed rozpoczęciem pracy.

## 1. Cel projektu

Prosta gra w kółko i krzyżyk w przeglądarce: **gracz (X) kontra komputer (O)**.
Wynik każdej zakończonej partii zapisywany jest w bazie PostgreSQL uruchomionej w Dockerze.

Priorytet: **szybkie uruchomienie** — cała aplikacja ma wstawać jedną komendą `docker compose up --build`.
Bez zbędnych zależności, bez nadmiarowej architektury.

## 2. Zasady pracy z repozytorium (WAŻNE)

- Projekt jest połączony z repozytorium na GitHubie.
- **Agent NIE wykonuje commitów, NIE pushuje, NIE tworzy branchy ani pull requestów.** Commity robi użytkownik ręcznie.
- Agent może używać `git status` / `git diff` tylko do podglądu zmian.
- Po zakończeniu zadania agent podaje krótkie podsumowanie zmienionych plików i proponowany opis commita (jako tekst, bez wykonywania).
- Nie commituj/nie twórz plików z sekretami. Prawdziwy `.env` jest w `.gitignore`, w repo jest tylko `.env.example`.
- Lokalne środowisko Pythona (`backend/venv/`) jest w `.gitignore` i w `backend/.dockerignore` — nie trafia ani do repo, ani do obrazu Dockera.

## 3. Stos technologiczny

| Warstwa   | Technologia                                                         |
|-----------|---------------------------------------------------------------------|
| Frontend  | React 18 + Vite (JavaScript), Tailwind CSS (plugin `@tailwindcss/vite`), `fetch` (bez axios) |
| Backend   | Python 3.12 + FastAPI + Uvicorn, SQLAlchemy 2.x, psycopg (v3), Pydantic v2 |
| Baza      | PostgreSQL 16 (obraz `postgres:16-alpine`) w Dockerze               |
| Uruchomienie | Docker Compose (3 serwisy: `db`, `backend`, `frontend`)          |

Bez Redux, bez bibliotek komponentów UI (Tailwind to tylko narzędzie do stylowania), bez Alembica (tabela tworzona przy starcie przez `Base.metadata.create_all`).

## 4. Struktura katalogów

```
.
├── CLAUDE.md
├── README.md
├── PROJECT.md
├── docker-compose.yml
├── .env.example
├── .gitignore
├── backend/
│   ├── venv/                # lokalne środowisko Pythona (ignorowane przez git i Dockera)
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── __init__.py
│       ├── main.py          # FastAPI app, CORS, endpointy (cienkie), create_all przy starcie
│       ├── database.py      # engine, SessionLocal, Base, get_db
│       ├── models.py        # model ORM Game (SQLAlchemy)
│       ├── schemas.py       # GameCreate, GameOut (Pydantic)
│       ├── repositories/
│       │   ├── __init__.py
│       │   └── game_repository.py  # GameRepository — dostęp do bazy przez ORM
│       └── services/
│           ├── __init__.py
│           └── game_service.py     # GameService — logika biznesowa gier
└── frontend/
    ├── .dockerignore
    ├── Dockerfile
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx           # układ: plansza + panel boczny
        ├── index.css         # @import "tailwindcss" + motyw (@theme: neonowe kolory, glow, animacje)
        ├── api.js            # saveGame(), getGames()
        ├── game/
        │   ├── logic.js      # checkWinner(), isDraw(), WIN_LINES
        │   └── ai.js         # getComputerMove()
        └── components/
            ├── Board.jsx
            ├── Square.jsx
            ├── PlayerForm.jsx
            └── GameHistory.jsx
```

## 5. Baza danych

Tabela `games`:

| Kolumna            | Typ                         | Opis                                          |
|--------------------|-----------------------------|-----------------------------------------------|
| `id`               | SERIAL PRIMARY KEY          |                                               |
| `username`         | VARCHAR(50) NOT NULL        | nazwa gracza                                  |
| `result`           | VARCHAR(4) NOT NULL         | `WIN` / `LOSE` / `DRAW` (z perspektywy gracza) |
| `duration_seconds` | INTEGER NOT NULL            | czas partii: od kliknięcia „Graj” do końca gry |
| `played_at`        | TIMESTAMPTZ NOT NULL DEFAULT now() | data i godzina zakończenia partii      |

- `result` walidowany po stronie backendu (Pydantic `Literal["WIN","LOSE","DRAW"]`) i w bazie (`CHECK`).
- `username`: po `strip()`, długość 1–50 znaków.
- `duration_seconds` ≥ 0.

## 6. Backend — API

Bazowy URL: `http://localhost:8000`

| Metoda | Ścieżka        | Opis                                                        |
|--------|----------------|-------------------------------------------------------------|
| GET    | `/api/health`  | `{"status": "ok"}`                                          |
| POST   | `/api/games`   | zapis wyniku. Body: `{"username": "Ala", "result": "WIN", "duration_seconds": 42}` → 201 + zapisany rekord |
| GET    | `/api/games?limit=10` | ostatnie gry, sortowane malejąco po `played_at` (domyślnie 10, max 100) |

- Lokalne środowisko Pythona w `backend/venv/` (`python3 -m venv venv` — lokalnie może to być starszy Python, np. 3.10; kod musi być z nim zgodny); katalog jest w `.gitignore` i `.dockerignore`. W kontenerze zależności instalowane są z `requirements.txt` bez venv.
- Konfiguracja z `DATABASE_URL` (np. `postgresql+psycopg://ttt:ttt@db:5432/tictactoe`).
- CORS: zezwól na `http://localhost:5173` (wartość z env `CORS_ORIGINS`).
- Przy starcie: `Base.metadata.create_all(engine)`. Backend powinien poczekać na bazę — w compose użyj `depends_on` z `condition: service_healthy` + healthcheck `pg_isready` w serwisie `db`.
- Swagger dostępny pod `http://localhost:8000/docs`.

### Architektura backendu: model → repository → service

Dostęp do bazy **wyłącznie przez ORM SQLAlchemy 2.x** (`Mapped`, `mapped_column`, `select()`), bez surowego SQL.
Przepływ żądania: **endpoint → service → repository → model/baza**. Każda warstwa zależy tylko od warstwy niżej.

| Warstwa | Plik | Odpowiedzialność |
|---------|------|------------------|
| Model | `models.py` | Mapowanie ORM tabeli `games` + ograniczenia (`CHECK`). Bez logiki. |
| Repository | `repositories/game_repository.py` | `GameRepository(db: Session)`: operacje na bazie — `add(game) -> Game` (add + commit + refresh), `list_recent(limit) -> list[Game]`. Bez reguł biznesowych. |
| Service | `services/game_service.py` | `GameService(repository)`: logika — `create_game(data: GameCreate) -> Game` (budowa modelu ze schematu), `get_recent_games(limit) -> list[Game]` (domyślnie 10, max 100). Nie zna `Session` ani FastAPI. |
| Endpointy | `main.py` | Cienkie: walidacja przez schematy Pydantic, wywołanie serwisu, zwrot `GameOut`. Bez zapytań do bazy. |

- Zależności składane przez `Depends`: `get_db` → `get_game_repository` → `get_game_service`.
- Schematy Pydantic (`schemas.py`) to warstwa wejścia/wyjścia API — repozytorium operuje na modelach ORM, nie na schematach.

## 7. Frontend — wymagania UI i logika gry

### Układ
- Dwie kolumny: **po lewej plansza 3×3**, **po prawej (obok planszy) panel** z:
  1. formularzem: pole tekstowe „Nazwa gracza” + przycisk **„Graj”**,
  2. statusem gry (np. „Twój ruch”, „Komputer myśli…”, „Wygrałeś!”, „Przegrałeś”, „Remis”),
  3. licznikiem czasu bieżącej partii,
  4. tabelą **ostatnich 5 gier** z bazy (frontend wywołuje `GET /api/games?limit=5`) (nazwa, wynik, czas, data).
- Na wąskich ekranach panel może przejść pod planszę.

### Przepływ
1. Na starcie plansza jest **zablokowana** (pola nieklikalne, wizualnie wyszarzone).
2. Przycisk „Graj” jest nieaktywny, dopóki nazwa (po `trim()`) jest pusta.
3. Kliknięcie „Graj”: czyści planszę, odblokowuje ją, zapisuje czas startu, uruchamia licznik. Pole nazwy jest zablokowane w trakcie partii.
4. **Gracz zawsze zaczyna i gra X**, komputer gra O.
5. Po ruchu gracza: sprawdzenie wyniku; jeśli gra trwa — komputer wykonuje ruch po krótkim opóźnieniu (~400 ms). W tym czasie plansza jest zablokowana.
6. Koniec gry (wygrana / przegrana / remis): plansza się blokuje, podświetlana jest zwycięska linia, wynik wysyłany jest `POST /api/games`, a następnie odświeżana jest lista historii.
7. Przycisk „Graj” ponownie aktywny — zmienia się na „Zagraj ponownie”; nazwę można zmienić.
8. Błąd zapisu do API: pokaż komunikat w panelu, ale nie blokuj gry.

### AI komputera (`game/ai.js`)
Prosta strategia, w tej kolejności:
1. Jeśli komputer może wygrać jednym ruchem — wygrywa.
2. Jeśli gracz może wygrać w następnym ruchu — blokuje.
3. W przeciwnym razie losowe wolne pole.

Logika gry (`logic.js`, `ai.js`) ma być czystymi funkcjami bez zależności od Reacta.

### Wygląd
- Motyw **galaktyczny / kosmiczny**: ciemne tło (granat, fiolet, mgławica, gwiazdy), neonowe kolory z poświatą.
- X — neonowy cyjan, O — neonowa magenta; wygrana — zieleń, przegrana — róż/czerwień, remis — fiolet.
- Stylowanie klasami Tailwind w komponentach; wspólne kolory, cienie i animacje w `@theme` w `index.css`.
- Animacje respektują `prefers-reduced-motion`; tekst musi mieć czytelny kontrast.

### Konfiguracja
- Adres API z `import.meta.env.VITE_API_URL` (domyślnie `http://localhost:8000`).

## 8. Docker / uruchomienie

`docker-compose.yml` zawiera:
- `db`: `postgres:16-alpine`, port `5432:5432`, wolumen `pgdata`, zmienne `POSTGRES_USER/PASSWORD/DB` z `.env`, healthcheck `pg_isready`.
- `backend`: build `./backend`, port `8000:8000`, `uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload`, kod zamontowany jako wolumen (hot reload).
- `frontend`: build `./frontend`, port `5173:5173`, `npm run dev -- --host`, kod zamontowany jako wolumen + anonimowy wolumen na `node_modules`.
  Po zmianie zależności w `package.json` przebuduj frontend z odświeżeniem tego wolumenu: `docker compose up -d --build -V frontend`.

Wszystkie zmienne w `docker-compose.yml` są wymagane (`${ZMIENNA:?komunikat}`) — bez `.env` Compose kończy się czytelnym błędem zamiast startować z pustą konfiguracją.

Domyślne wartości `.env.example`:
```
POSTGRES_USER=ttt
POSTGRES_PASSWORD=ttt
POSTGRES_DB=tictactoe
DATABASE_URL=postgresql+psycopg://ttt:ttt@db:5432/tictactoe
CORS_ORIGINS=http://localhost:5173
VITE_API_URL=http://localhost:8000
```

Komendy:
```bash
cp .env.example .env
docker compose up --build
```
- Front: http://localhost:5173
- API: http://localhost:8000/docs
- Podgląd bazy: `docker compose exec db psql -U ttt -d tictactoe -c "SELECT * FROM games ORDER BY played_at DESC;"`

`README.md` ma zawierać dokładnie te kroki uruchomienia.

## 9. Kolejność realizacji (dla agenta)

1. Pliki główne: `.gitignore` (`node_modules`, `__pycache__`, `*.pyc`, `.env`, `dist`, `venv/`, `.DS_Store`), `.env.example`, `docker-compose.yml`, `.dockerignore` w `backend/` i `frontend/`.
2. Backend: model ORM, schematy, repository, service, endpointy; sprawdzenie `/api/health` i `/docs`.
3. Frontend: logika gry + AI, komponenty, połączenie z API.
4. Wygląd: galaktyczny motyw w Tailwind CSS (bez zmian w logice).
5. `README.md` z instrukcją uruchomienia.
6. Weryfikacja end-to-end: `docker compose up --build`, zagranie partii, sprawdzenie rekordu w bazie przez `psql`.
7. Podsumowanie zmian + propozycja opisu commita (bez commitowania).

## 10. Kryteria akceptacji

- [x] `docker compose up --build` na czystym repo uruchamia wszystkie 3 serwisy bez ręcznych kroków (poza `cp .env.example .env`).
- [x] Plansza nie reaguje na kliknięcia przed podaniem nazwy i kliknięciem „Graj”.
- [x] Gracz gra X i zaczyna; komputer odpowiada ruchem O, wygrywa gdy może i blokuje wygraną gracza.
- [x] Po zakończeniu partii w tabeli `games` pojawia się rekord z nazwą, wynikiem (`WIN`/`LOSE`/`DRAW`), czasem w sekundach i datą.
- [x] Panel obok planszy pokazuje 5 ostatnich gier, odświeżany po każdej partii.
- [x] Nie można kliknąć zajętego pola ani grać po zakończeniu partii.
- [x] Agent nie wykonał żadnego commita ani pusha.

## 11. Styl kodu

- Python: type hints, krótkie funkcje, PEP 8. Backend w warstwach model → repository → service (sekcja 6); endpointy nie odwołują się bezpośrednio do bazy.
- React: komponenty funkcyjne + hooki (`useState`, `useEffect`), bez klas.
- Teksty w UI po polsku, kod i nazwy zmiennych po angielsku.
- Nie dodawaj funkcji spoza tego dokumentu bez pytania użytkownika (np. logowanie, ranking, poziomy trudności).
