from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, get_db
from app.db.models import User
from app.learning import service
from app.learning.chord_validator import validate_chord
from app.learning.schemas import (
    BadgeOut,
    CompleteLessonResponse,
    LessonDetailResponse,
    LessonResponse,
    LevelResponse,
    UserProgressSummary,
    ValidateChordRequest,
    ValidateChordResponse,
)

router = APIRouter(prefix="/learning", tags=["learning"])


@router.get("/levels", response_model=list[LevelResponse])
async def list_levels(
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> list[LevelResponse]:
    return await service.get_levels_with_progress(db, current_user.id)


@router.get("/levels/{slug}/lessons", response_model=list[LessonResponse])
async def list_level_lessons(
    slug: str,
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> list[LessonResponse]:
    return await service.get_level_lessons(db, slug, current_user.id)


@router.get("/lessons/{slug}", response_model=LessonDetailResponse)
async def get_lesson(
    slug: str,
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> LessonDetailResponse:
    lesson = await service.get_lesson_detail(db, slug, current_user.id)
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    return lesson


@router.post("/lessons/{slug}/complete", response_model=CompleteLessonResponse)
async def complete_lesson(
    slug: str,
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> CompleteLessonResponse:
    return await service.complete_lesson(db, slug, current_user.id)


@router.post("/validate-chord", response_model=ValidateChordResponse)
async def validate_chord_endpoint(
    payload: ValidateChordRequest,
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> ValidateChordResponse:
    lesson_detail = await service.get_lesson_detail(db, payload.lesson_slug, current_user.id)
    level_slug = lesson_detail.level_slug if lesson_detail else ""

    result = validate_chord(payload.audio_base64, payload.expected_chord, level_slug)

    await service.record_chord_attempt(
        db,
        lesson_slug=payload.lesson_slug,
        user_id=current_user.id,
        is_correct=result["is_correct"],
        confidence=result["confidence"],
    )

    return ValidateChordResponse(**result)


@router.get("/progress", response_model=UserProgressSummary)
async def get_progress(
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> UserProgressSummary:
    return await service.get_user_progress_summary(db, current_user.id)


@router.get("/badges", response_model=list[BadgeOut])
async def get_badges(
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> list[BadgeOut]:
    return await service.get_badges_for_user(db, current_user.id)
