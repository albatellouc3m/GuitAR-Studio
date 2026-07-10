from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token, hash_password, verify_password
from app.repositories.user_repo import UserRepo
from app.schemas.auth import LoginIn, RegisterIn, TokenOut, UpdateProfileIn, UserOut


class AuthService:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db
        self._repo = UserRepo(db)

    async def register(self, payload: RegisterIn) -> UserOut:
        existing = await self._repo.get_by_email(payload.email)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered",
            )
        if payload.username:
            taken = await self._repo.get_by_username(payload.username)
            if taken is not None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Username already taken",
                )
        hashed = hash_password(payload.password)
        user = await self._repo.create(
            email=payload.email,
            hashed_password=hashed,
            username=payload.username,
        )
        return UserOut.model_validate(user)

    async def authenticate(self, payload: LoginIn) -> str:
        user = await self._repo.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return create_access_token(data={"sub": str(user.id)})

    async def login(self, payload: LoginIn) -> TokenOut:
        token = await self.authenticate(payload)
        return TokenOut(access_token=token)

    async def update_profile(self, user_id: str, payload: UpdateProfileIn) -> UserOut:
        if payload.username is not None:
            existing = await self._repo.get_by_username(payload.username)
            if existing is not None and str(existing.id) != user_id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Username already taken",
                )

        clear_avatar = payload.avatar_url == ""
        user = await self._repo.update_profile(
            user_id=user_id,
            username=payload.username,
            avatar_url=payload.avatar_url if not clear_avatar else None,
            clear_avatar=clear_avatar,
        )
        if user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        return UserOut.model_validate(user)
