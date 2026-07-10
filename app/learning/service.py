from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Song
from app.learning.models import Badge, Lesson, LearningLevel, UserBadge, UserProgress
from app.learning.schemas import (
    BadgeOut,
    CompleteLessonResponse,
    LessonDetailResponse,
    LessonResponse,
    LevelResponse,
    UserProgressSummary,
)


# ── Badge helpers ─────────────────────────────────────────────────────────────

async def _sync_badges(db: AsyncSession, user_id: str, streak_days: int = 0) -> list[str]:
    """Check all badge conditions for user and award any not yet earned. Returns all earned slugs."""
    all_badges_result = await db.execute(select(Badge))
    all_badges = all_badges_result.scalars().all()

    earned_result = await db.execute(
        select(Badge.slug).join(UserBadge, UserBadge.badge_id == Badge.id).where(
            UserBadge.user_id == user_id
        )
    )
    earned_slugs: set[str] = {row[0] for row in earned_result.all()}
    badge_by_slug = {b.slug: b for b in all_badges}

    # ── Conditions ───────────────────────────────────────────────────────────

    song_count_result = await db.execute(
        select(func.count(Song.id)).where(Song.owner_id == user_id)
    )
    song_count = song_count_result.scalar() or 0

    perfect_result = await db.execute(
        select(func.count(UserProgress.id)).where(
            UserProgress.user_id == user_id,
            UserProgress.last_chord_confidence >= 0.9,
        )
    )
    has_perfect = (perfect_result.scalar() or 0) > 0

    chapter_done: dict[str, bool] = {}
    for level_slug in ("fundamentos", "acordes-abiertos"):
        level_result = await db.execute(
            select(LearningLevel).where(LearningLevel.slug == level_slug)
        )
        level = level_result.scalar_one_or_none()
        if level is None:
            chapter_done[level_slug] = False
            continue
        total_result = await db.execute(
            select(func.count(Lesson.id)).where(
                Lesson.level_id == level.id, Lesson.is_active.is_(True)
            )
        )
        total = total_result.scalar() or 0
        done_result = await db.execute(
            select(func.count(UserProgress.id)).where(
                UserProgress.user_id == user_id,
                UserProgress.level_id == level.id,
                UserProgress.status == "completed",
            )
        )
        done = done_result.scalar() or 0
        chapter_done[level_slug] = total > 0 and done >= total

    conditions: dict[str, bool] = {
        "first-song":    song_count >= 1,
        "songs-10":      song_count >= 10,
        "songs-20":      song_count >= 20,
        "streak-3":      streak_days >= 3,
        "streak-7":      streak_days >= 7,
        "chapter-1":     chapter_done.get("fundamentos", False),
        "chapter-2":     chapter_done.get("acordes-abiertos", False),
        "perfect-chord": has_perfect,
    }

    new_slugs: list[str] = []
    for slug, met in conditions.items():
        if met and slug not in earned_slugs and slug in badge_by_slug:
            db.add(UserBadge(user_id=user_id, badge_id=badge_by_slug[slug].id))
            new_slugs.append(slug)

    if new_slugs:
        await db.flush()

    return list(earned_slugs | set(new_slugs))


async def get_badges_for_user(db: AsyncSession, user_id: str) -> list[BadgeOut]:
    """Return all badges with earned_at if the user has earned them."""
    result = await db.execute(
        select(Badge, UserBadge.earned_at)
        .outerjoin(
            UserBadge,
            (UserBadge.badge_id == Badge.id) & (UserBadge.user_id == user_id),
        )
        .order_by(UserBadge.earned_at.desc().nulls_last(), Badge.id.asc())
    )
    return [
        BadgeOut(
            slug=badge.slug,
            title=badge.title,
            description=badge.description,
            icon=badge.icon,
            earned_at=earned_at,
        )
        for badge, earned_at in result.all()
    ]


# ── Learning levels ───────────────────────────────────────────────────────────

async def get_levels_with_progress(
    db: AsyncSession,
    user_id: str,
) -> list[LevelResponse]:
    levels_result = await db.execute(
        select(LearningLevel)
        .where(LearningLevel.is_active.is_(True))
        .order_by(LearningLevel.level_order.asc())
    )
    levels = levels_result.scalars().all()

    result = []
    previous_completed = True

    for level in levels:
        lessons_result = await db.execute(
            select(Lesson)
            .where(Lesson.level_id == level.id, Lesson.is_active.is_(True))
        )
        lessons = lessons_result.scalars().all()
        total_lessons = len(lessons)

        if total_lessons == 0:
            completed_lessons = 0
            status = "not_started" if previous_completed else "locked"
        else:
            lesson_ids = [l.id for l in lessons]
            progress_result = await db.execute(
                select(func.count(UserProgress.id)).where(
                    UserProgress.user_id == user_id,
                    UserProgress.lesson_id.in_(lesson_ids),
                    UserProgress.status == "completed",
                )
            )
            completed_lessons = progress_result.scalar() or 0

            if not previous_completed:
                status = "locked"
            elif completed_lessons == total_lessons:
                status = "completed"
            elif completed_lessons > 0:
                status = "in_progress"
            else:
                status = "not_started"

        result.append(
            LevelResponse(
                id=level.id,
                slug=level.slug,
                title=level.title,
                description=level.description,
                level_order=level.level_order,
                total_lessons=total_lessons,
                completed_lessons=completed_lessons,
                status=status,
            )
        )

        previous_completed = status == "completed"

    return result


async def get_level_lessons(
    db: AsyncSession,
    level_slug: str,
    user_id: str,
) -> list[LessonResponse]:
    level_result = await db.execute(
        select(LearningLevel).where(LearningLevel.slug == level_slug)
    )
    level = level_result.scalar_one_or_none()
    if level is None:
        return []

    lessons_result = await db.execute(
        select(Lesson)
        .where(Lesson.level_id == level.id, Lesson.is_active.is_(True))
        .order_by(Lesson.lesson_order.asc())
    )
    lessons = lessons_result.scalars().all()

    result = []
    for lesson in lessons:
        progress_result = await db.execute(
            select(UserProgress).where(
                UserProgress.user_id == user_id,
                UserProgress.lesson_id == lesson.id,
            )
        )
        progress = progress_result.scalar_one_or_none()
        result.append(
            LessonResponse(
                id=lesson.id,
                slug=lesson.slug,
                title=lesson.title,
                lesson_order=lesson.lesson_order,
                content=lesson.content,
                expected_chord=lesson.expected_chord,
                tab_notation=lesson.tab_notation,
                status=progress.status if progress else None,
            )
        )

    return result


async def get_lesson_detail(
    db: AsyncSession,
    lesson_slug: str,
    user_id: str,
) -> LessonDetailResponse | None:
    lesson_result = await db.execute(
        select(Lesson).where(Lesson.slug == lesson_slug)
    )
    lesson = lesson_result.scalar_one_or_none()
    if lesson is None:
        return None

    level_result = await db.execute(
        select(LearningLevel).where(LearningLevel.id == lesson.level_id)
    )
    level = level_result.scalar_one_or_none()
    if level is None:
        return None

    total_lessons_result = await db.execute(
        select(func.count(Lesson.id)).where(
            Lesson.level_id == level.id, Lesson.is_active.is_(True)
        )
    )
    total_lessons = total_lessons_result.scalar() or 0

    progress_result = await db.execute(
        select(UserProgress).where(
            UserProgress.user_id == user_id,
            UserProgress.lesson_id == lesson.id,
        )
    )
    progress = progress_result.scalar_one_or_none()

    if progress is None:
        progress = UserProgress(
            user_id=user_id,
            lesson_id=lesson.id,
            level_id=level.id,
            status="in_progress",
        )
        db.add(progress)
        await db.flush()

    return LessonDetailResponse(
        id=lesson.id,
        slug=lesson.slug,
        title=lesson.title,
        lesson_order=lesson.lesson_order,
        total_lessons=total_lessons,
        content=lesson.content,
        expected_chord=lesson.expected_chord,
        tab_notation=lesson.tab_notation,
        level_slug=level.slug,
        level_title=level.title,
        status=progress.status,
    )


async def complete_lesson(
    db: AsyncSession,
    lesson_slug: str,
    user_id: str,
) -> CompleteLessonResponse:
    lesson_result = await db.execute(
        select(Lesson).where(Lesson.slug == lesson_slug)
    )
    lesson = lesson_result.scalar_one_or_none()
    if lesson is None:
        return CompleteLessonResponse(
            lesson_slug=lesson_slug,
            level_completed=False,
            next_lesson_slug=None,
        )

    progress_result = await db.execute(
        select(UserProgress).where(
            UserProgress.user_id == user_id,
            UserProgress.lesson_id == lesson.id,
        )
    )
    progress = progress_result.scalar_one_or_none()

    if progress is None:
        progress = UserProgress(
            user_id=user_id,
            lesson_id=lesson.id,
            level_id=lesson.level_id,
            status="completed",
            completed_at=datetime.now(timezone.utc),
        )
        db.add(progress)
    else:
        progress.status = "completed"
        progress.completed_at = datetime.now(timezone.utc)

    await db.flush()

    lessons_result = await db.execute(
        select(Lesson)
        .where(Lesson.level_id == lesson.level_id, Lesson.is_active.is_(True))
        .order_by(Lesson.lesson_order.asc())
    )
    all_level_lessons = lessons_result.scalars().all()
    lesson_ids = [l.id for l in all_level_lessons]

    completed_count_result = await db.execute(
        select(func.count(UserProgress.id)).where(
            UserProgress.user_id == user_id,
            UserProgress.lesson_id.in_(lesson_ids),
            UserProgress.status == "completed",
        )
    )
    completed_count = completed_count_result.scalar() or 0
    level_completed = completed_count == len(all_level_lessons)

    next_lesson_slug: str | None = None
    lesson_order_list = sorted(all_level_lessons, key=lambda l: l.lesson_order)
    for i, l in enumerate(lesson_order_list):
        if l.id == lesson.id and i + 1 < len(lesson_order_list):
            next_lesson_slug = lesson_order_list[i + 1].slug
            break

    if next_lesson_slug is None and level_completed:
        level_result = await db.execute(
            select(LearningLevel).where(LearningLevel.id == lesson.level_id)
        )
        current_level = level_result.scalar_one_or_none()
        if current_level:
            next_level_result = await db.execute(
                select(LearningLevel)
                .where(LearningLevel.level_order == current_level.level_order + 1)
                .where(LearningLevel.is_active.is_(True))
            )
            next_level = next_level_result.scalar_one_or_none()
            if next_level:
                first_lesson_result = await db.execute(
                    select(Lesson)
                    .where(Lesson.level_id == next_level.id, Lesson.is_active.is_(True))
                    .order_by(Lesson.lesson_order.asc())
                )
                first_lesson = first_lesson_result.scalars().first()
                if first_lesson:
                    next_lesson_slug = first_lesson.slug

    try:
        await _sync_badges(db, user_id, streak_days=0)
    except Exception:
        pass

    return CompleteLessonResponse(
        lesson_slug=lesson_slug,
        level_completed=level_completed,
        next_lesson_slug=next_lesson_slug,
    )


async def record_chord_attempt(
    db: AsyncSession,
    lesson_slug: str,
    user_id: str,
    is_correct: bool,
    confidence: float,
) -> None:
    lesson_result = await db.execute(
        select(Lesson).where(Lesson.slug == lesson_slug)
    )
    lesson = lesson_result.scalar_one_or_none()
    if lesson is None:
        return

    progress_result = await db.execute(
        select(UserProgress).where(
            UserProgress.user_id == user_id,
            UserProgress.lesson_id == lesson.id,
        )
    )
    progress = progress_result.scalar_one_or_none()

    if progress is None:
        progress = UserProgress(
            user_id=user_id,
            lesson_id=lesson.id,
            level_id=lesson.level_id,
            status="in_progress",
            attempts=1,
        )
        db.add(progress)
    else:
        progress.attempts = (progress.attempts or 0) + 1

    if is_correct:
        progress.last_chord_confidence = confidence
        progress.status = "completed"
        progress.completed_at = datetime.now(timezone.utc)

    await db.flush()

    if confidence >= 0.9:
        try:
            await _sync_badges(db, user_id, streak_days=0)
        except Exception:
            pass


async def get_user_progress_summary(
    db: AsyncSession,
    user_id: str,
) -> UserProgressSummary:
    total_result = await db.execute(
        select(func.count(UserProgress.id)).where(
            UserProgress.user_id == user_id,
            UserProgress.status == "completed",
        )
    )
    total_completed = total_result.scalar() or 0

    total_lessons_result = await db.execute(
        select(func.count(Lesson.id)).where(Lesson.is_active.is_(True))
    )
    total_lessons = total_lessons_result.scalar() or 0
    progress_pct = round((total_completed / total_lessons * 100) if total_lessons > 0 else 0.0, 1)

    completed_dates_result = await db.execute(
        select(UserProgress.completed_at).where(
            UserProgress.user_id == user_id,
            UserProgress.status == "completed",
            UserProgress.completed_at.isnot(None),
        )
    )
    completed_dates = [row[0] for row in completed_dates_result.all() if row[0] is not None]
    unique_dates = sorted(
        {dt.date() for dt in completed_dates},
        reverse=True,
    )

    streak_days = 0
    today = datetime.now(timezone.utc).date()
    if unique_dates:
        start = (
            today
            if today in unique_dates
            else (today - timedelta(days=1) if (today - timedelta(days=1)) in unique_dates else None)
        )
        if start:
            expected = start
            for d in unique_dates:
                if d == expected:
                    streak_days += 1
                    expected = d - timedelta(days=1)
                else:
                    break

    in_progress_result = await db.execute(
        select(UserProgress, Lesson, LearningLevel)
        .join(Lesson, Lesson.id == UserProgress.lesson_id)
        .join(LearningLevel, LearningLevel.id == UserProgress.level_id)
        .where(
            UserProgress.user_id == user_id,
            UserProgress.status == "in_progress",
        )
        .order_by(LearningLevel.level_order.asc(), Lesson.lesson_order.asc())
    )
    in_progress_rows = in_progress_result.all()

    current_level_slug = None
    current_level_title = None
    current_level_order = None
    current_lesson_slug = None

    if in_progress_rows:
        _, lesson, level = in_progress_rows[0]
        current_level_slug = level.slug
        current_level_title = level.title
        current_level_order = level.level_order
        current_lesson_slug = lesson.slug
    else:
        not_started_result = await db.execute(
            select(Lesson, LearningLevel)
            .join(LearningLevel, LearningLevel.id == Lesson.level_id)
            .where(Lesson.is_active.is_(True))
            .order_by(LearningLevel.level_order.asc(), Lesson.lesson_order.asc())
        )
        not_started_rows = not_started_result.all()
        completed_lesson_ids_result = await db.execute(
            select(UserProgress.lesson_id).where(
                UserProgress.user_id == user_id,
                UserProgress.status == "completed",
            )
        )
        completed_ids = {row[0] for row in completed_lesson_ids_result.all()}

        for lesson, level in not_started_rows:
            if lesson.id not in completed_ids:
                current_level_slug = level.slug
                current_level_title = level.title
                current_level_order = level.level_order
                current_lesson_slug = lesson.slug
                break

    # Sync and fetch earned badge slugs — non-fatal: if badges table doesn't
    # exist yet (migration pending) the rest of the summary still returns fine.
    try:
        earned_slugs = await _sync_badges(db, user_id, streak_days=streak_days)
    except Exception:
        earned_slugs = []

    return UserProgressSummary(
        current_level_slug=current_level_slug,
        current_level_title=current_level_title,
        current_level_order=current_level_order,
        current_lesson_slug=current_lesson_slug,
        progress_pct=progress_pct,
        streak_days=streak_days,
        total_completed_lessons=total_completed,
        badges=earned_slugs,
    )
