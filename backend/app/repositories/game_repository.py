from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Game


class GameRepository:
    """Database access for games. ORM only, no business rules."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def add(self, game: Game) -> Game:
        self._db.add(game)
        self._db.commit()
        self._db.refresh(game)
        return game

    def list_recent(self, limit: int) -> list[Game]:
        stmt = select(Game).order_by(Game.played_at.desc(), Game.id.desc()).limit(limit)
        return list(self._db.scalars(stmt))
