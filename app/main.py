import logging
from contextlib import asynccontextmanager
from typing import Any

import redis.asyncio as aioredis
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.db.session import AsyncSessionLocal, async_engine
from app.web.demo import router as demo_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger(__name__)

_settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await async_engine.dispose()


def create_app() -> FastAPI:
    application = FastAPI(
        title=_settings.APP_NAME,
        debug=_settings.DEBUG,
        lifespan=lifespan,
    )

    application.include_router(api_router, prefix="/api/v1")
    application.include_router(demo_router)

    @application.get("/health", tags=["ops"])
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    @application.get("/ready", tags=["ops"])
    async def ready() -> Any:
        db_ok = False
        redis_ok = False
        errors: dict[str, str] = {}

        try:
            async with AsyncSessionLocal() as session:
                await session.execute(text("SELECT 1"))
            db_ok = True
        except Exception as exc:
            errors["db"] = str(exc)

        try:
            r = aioredis.from_url(_settings.REDIS_URL, socket_connect_timeout=2)
            await r.ping()
            await r.aclose()
            redis_ok = True
        except Exception as exc:
            errors["redis"] = str(exc)

        if db_ok and redis_ok:
            return {"db": "ok", "redis": "ok"}

        body: dict[str, str] = {}
        body["db"] = "ok" if db_ok else errors.get("db", "unreachable")
        body["redis"] = "ok" if redis_ok else errors.get("redis", "unreachable")
        return JSONResponse(status_code=503, content=body)

    return application


app = create_app()
