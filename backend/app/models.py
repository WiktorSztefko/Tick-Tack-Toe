from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Game(Base):
    """ORM mapping of a single finished game (result from the player's perspective)."""

    __tablename__ = "games"
    __table_args__ = (
        CheckConstraint("result IN ('WIN', 'LOSE', 'DRAW')", name="ck_games_result"),
        CheckConstraint("duration_seconds >= 0", name="ck_games_duration_non_negative"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    username: Mapped[str] = mapped_column(String(50), nullable=False)
    result: Mapped[str] = mapped_column(String(4), nullable=False)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    played_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), index=True
    )
