from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

GameResult = Literal["WIN", "LOSE", "DRAW"]
Username = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]


class GameCreate(BaseModel):
    username: Username
    result: GameResult
    duration_seconds: int = Field(ge=0)


class GameOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    result: GameResult
    duration_seconds: int
    played_at: datetime
