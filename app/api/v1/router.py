from fastapi import APIRouter

from app.api.v1.analysis import router as analysis_router
from app.api.v1.auth import router as auth_router
from app.api.v1.songs import router as songs_router
from app.learning.router import router as learning_router

api_router = APIRouter()

api_router.include_router(auth_router)
api_router.include_router(songs_router)
api_router.include_router(analysis_router)
api_router.include_router(learning_router)
