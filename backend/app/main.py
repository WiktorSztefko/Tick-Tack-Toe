import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db
from app.models import Game
from app.repositories.game_repository import GameRepository
from app.schemas import GameCreate, GameOut
from app.services.game_service import DEFAULT_GAMES_LIMIT, MAX_GAMES_LIMIT, GameService


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    Base.metadata.create_all(bind=engine)
    yield


def parse_origins(raw: str) -> list[str]:
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


app = FastAPI(title="Kółko i krzyżyk — API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=parse_origins(os.getenv("CORS_ORIGINS", "http://localhost:5173")),
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def get_game_repository(db: Annotated[Session, Depends(get_db)]) -> GameRepository:
    return GameRepository(db)


def get_game_service(
    repository: Annotated[GameRepository, Depends(get_game_repository)],
) -> GameService:
    return GameService(repository)


GameServiceDep = Annotated[GameService, Depends(get_game_service)]


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/games", response_model=GameOut, status_code=status.HTTP_201_CREATED)
def create_game(data: GameCreate, service: GameServiceDep) -> Game:
    return service.create_game(data)


@app.get("/api/games", response_model=list[GameOut])
def list_games(
    service: GameServiceDep,
    limit: Annotated[int, Query(ge=1, le=MAX_GAMES_LIMIT)] = DEFAULT_GAMES_LIMIT,
) -> list[Game]:
    return service.get_recent_games(limit)
