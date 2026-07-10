from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import User


class UserRepo:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    async def get_by_id(self, id: str) -> User | None:
        result = await self._db.execute(select(User).where(User.id == id))
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> User | None:
        result = await self._db.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    async def get_by_username(self, username: str) -> User | None:
        result = await self._db.execute(select(User).where(User.username == username))
        return result.scalar_one_or_none()

    async def create(
        self,
        email: str,
        hashed_password: str,
        username: str | None = None,
    ) -> User:
        user = User(email=email, password_hash=hashed_password, username=username)
        self._db.add(user)
        await self._db.flush()
        await self._db.refresh(user)
        return user

    async def update_profile(
        self,
        user_id: str,
        username: str | None = None,
        avatar_url: str | None = None,
        clear_avatar: bool = False,
    ) -> User | None:
        result = await self._db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if user is None:
            return None
        if username is not None:
            user.username = username
        if avatar_url is not None:
            user.avatar_url = avatar_url
        elif clear_avatar:
            user.avatar_url = None
        await self._db.flush()
        await self._db.refresh(user)
        return user
