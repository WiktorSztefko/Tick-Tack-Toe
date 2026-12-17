from app.models import Game
from app.repositories.game_repository import GameRepository
from app.schemas import GameCreate

DEFAULT_GAMES_LIMIT = 10
MAX_GAMES_LIMIT = 100


class GameService:
    """Business logic for games. Knows nothing about sessions or HTTP."""

    def __init__(self, repository: GameRepository) -> None:
        self._repository = repository

    def create_game(self, data: GameCreate) -> Game:
        game = Game(
            username=data.username,
            result=data.result,
            duration_seconds=data.duration_seconds,
        )
        return self._repository.add(game)

    def get_recent_games(self, limit: int = DEFAULT_GAMES_LIMIT) -> list[Game]:
        safe_limit = max(1, min(limit, MAX_GAMES_LIMIT))
        return self._repository.list_recent(safe_limit)
