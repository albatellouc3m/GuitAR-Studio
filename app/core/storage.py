import os
from pathlib import Path
from typing import Protocol, runtime_checkable

from fastapi import UploadFile

from app.core.config import get_settings


@runtime_checkable
class StorageBackend(Protocol):
    def save_upload(self, file: UploadFile, song_id: str) -> str: ...
    def get_path(self, song_id: str, filename: str) -> str: ...


class LocalStorage:
    def __init__(self, root: str) -> None:
        self._root = Path(root)

    def save_upload(self, file: UploadFile, song_id: str) -> str:
        dest_dir = self._root / song_id
        dest_dir.mkdir(parents=True, exist_ok=True)
        filename = file.filename or "upload"
        dest = dest_dir / filename
        contents = file.file.read()
        dest.write_bytes(contents)
        return str(dest)

    def get_path(self, song_id: str, filename: str) -> str:
        return str(self._root / song_id / filename)


def get_storage() -> LocalStorage:
    settings = get_settings()
    root = os.getenv("STORAGE_ROOT", settings.STORAGE_ROOT)
    return LocalStorage(root)
