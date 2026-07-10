from datetime import datetime

from pydantic import BaseModel, ConfigDict


class LevelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    title: str
    description: str | None
    level_order: int
    total_lessons: int
    completed_lessons: int
    status: str


class LessonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    title: str
    lesson_order: int
    content: dict
    expected_chord: str | None
    tab_notation: str | None
    status: str | None = None


class LessonDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    title: str
    lesson_order: int
    total_lessons: int
    content: dict
    expected_chord: str | None
    tab_notation: str | None
    level_slug: str
    level_title: str
    status: str


class ValidateChordRequest(BaseModel):
    audio_base64: str
    expected_chord: str
    lesson_slug: str


class ValidateChordResponse(BaseModel):
    detected_chord: str
    confidence: float
    is_correct: bool
    message: str


class CompleteLessonResponse(BaseModel):
    lesson_slug: str
    level_completed: bool
    next_lesson_slug: str | None


class BadgeOut(BaseModel):
    slug: str
    title: str
    description: str
    icon: str
    earned_at: datetime | None = None


class UserProgressSummary(BaseModel):
    current_level_slug: str | None
    current_level_title: str | None
    current_level_order: int | None
    current_lesson_slug: str | None
    progress_pct: float
    streak_days: int
    total_completed_lessons: int
    badges: list[str] = []
