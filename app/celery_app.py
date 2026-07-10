from celery import Celery

from app.core.config import get_settings

_settings = get_settings()

celery = Celery(
    "guitar_studio",
    broker=_settings.CELERY_BROKER_URL,
    backend=_settings.CELERY_RESULT_BACKEND,
    include=[
        "app.tasks.download",
        "app.tasks.preview",
        "app.tasks.fork",
        "app.tasks.chunk_preview",
        "app.tasks.separate",
        "app.tasks.chords",
        "app.tasks.midi",
        "app.tasks.persist",
    ],
)

celery.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_routes={
        "app.tasks.download.download_audio": {"queue": "default"},
        "app.tasks.preview.analyze_preview": {"queue": "medium"},
        "app.tasks.fork.fork_after_download": {"queue": "default"},
        "app.tasks.chunk_preview.analyze_chunk": {"queue": "medium"},
        "app.tasks.separate.separate_stems": {"queue": "heavy"},
        "app.tasks.chords.detect_chords": {"queue": "medium"},
        "app.tasks.midi.extract_midi": {"queue": "medium"},
        "app.tasks.persist.save_results": {"queue": "default"},
    },
    task_queues={
        "default": {},
        "medium": {},
        "heavy": {},
    },
)
