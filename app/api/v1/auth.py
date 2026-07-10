from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, get_db
from app.db.models import User
from app.schemas.auth import LoginIn, RegisterIn, TokenOut, UpdateProfileIn, UserOut
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterIn,
    db: AsyncSession = Depends(get_db),  # noqa: B008
) -> UserOut:
    service = AuthService(db)
    return await service.register(payload)


@router.post("/login", response_model=TokenOut, status_code=status.HTTP_200_OK)
async def login(
    payload: LoginIn,
    db: AsyncSession = Depends(get_db),  # noqa: B008
) -> TokenOut:
    service = AuthService(db)
    return await service.login(payload)


@router.get("/me", response_model=UserOut)
async def me(current_user: User = Depends(get_current_user)) -> UserOut:  # noqa: B008
    return UserOut.model_validate(current_user)


@router.patch("/me", response_model=UserOut)
async def update_profile(
    payload: UpdateProfileIn,
    current_user: User = Depends(get_current_user),  # noqa: B008
    db: AsyncSession = Depends(get_db),  # noqa: B008
) -> UserOut:
    service = AuthService(db)
    return await service.update_profile(str(current_user.id), payload)
