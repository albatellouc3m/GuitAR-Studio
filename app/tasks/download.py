import logging
import shutil
from pathlib import Path

from sqlalchemy import select

from app.celery_app import celery
from app.core.config import get_settings
from app.db.models import Analysis, Song
from app.db.session_sync import get_sync_db
from app.utils.itunes import fetch_cover_url

logger = logging.getLogger(__name__)


@celery.task(name="app.tasks.download.download_audio")
def download_audio(ctx: dict) -> dict:
    settings = get_settings()
    analysis_id = ctx["analysis_id"]
    song_id = ctx["song_id"]
    source_type = ctx["source_type"]
    source_ref = ctx["source_ref"]

    logger.info("download_audio started analysis_id=%s song_id=%s", analysis_id, song_id)

    out_dir = Path(settings.STORAGE_ROOT) / song_id
    out_dir.mkdir(parents=True, exist_ok=True)

    with get_sync_db() as db:
        row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
        analysis = row.scalar_one_or_none()
        if analysis is None:
            raise ValueError(f"Analysis {analysis_id} not found")
        analysis.step = "downloading"
        db.flush()

    try:
        if source_type == "url":
            audio_path, meta = _download_url(source_ref, out_dir)
            _update_song_meta(song_id, meta)
        else:
            audio_path = _copy_upload(source_ref, out_dir)

        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is not None:
                analysis.step = "separating"
                analysis.progress = 10
                db.flush()

        logger.info(
            "download_audio completed analysis_id=%s audio_path=%s", analysis_id, audio_path
        )
        ctx = dict(ctx)
        ctx["audio_path"] = str(audio_path)
        return ctx

    except Exception as exc:
        logger.error("download_audio failed analysis_id=%s error=%s", analysis_id, exc)
        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is not None:
                analysis.step = "failed"
                analysis.error = str(exc)[:512]
                db.flush()
        raise


def _download_url(url: str, out_dir: Path) -> tuple[Path, dict]:
    import yt_dlp

    ydl_opts = {
        "format": "bestaudio/best",
        "outtmpl": str(out_dir / "original.%(ext)s"),
        "quiet": True,
        "no_warnings": True,
        "noprogress": True,
        "noplaylist": True,
        "postprocessors": [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "wav",
            }
        ],
    }

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True) or {}

    return out_dir / "original.wav", info


def _parse_yt_meta(info: dict) -> tuple[str, str]:
    """Extract clean title and artist from yt-dlp info dict."""
    title = (info.get("track") or "").strip()
    artist = (info.get("artist") or info.get("creator") or "").strip()

    if not title:
        raw = (info.get("title") or "").strip()
        if " - " in raw:
            parts = raw.split(" - ", 1)
            artist = artist or parts[0].strip()
            title = parts[1].split("(")[0].split("[")[0].strip()
        else:
            title = raw

    if not artist:
        artist = (info.get("uploader") or "").strip()

    return title, artist


def _best_thumbnail(info: dict) -> str | None:
    """Return the highest-resolution thumbnail URL from yt-dlp info."""
    thumbnails = info.get("thumbnails") or []
    if thumbnails:
        # yt-dlp orders thumbnails from lowest to highest quality
        best = max(
            (t for t in thumbnails if t.get("url")),
            key=lambda t: (t.get("width") or 0) * (t.get("height") or 0),
            default=None,
        )
        if best:
            return best["url"]
    return info.get("thumbnail") or None


def _update_song_meta(song_id: str, info: dict) -> None:
    title, artist = _parse_yt_meta(info)
    if not title and not artist:
        return

    cover_url = fetch_cover_url(title, artist) if title else None
    if not cover_url:
        cover_url = _best_thumbnail(info)

    with get_sync_db() as db:
        row = db.execute(select(Song).where(Song.id == song_id))
        song = row.scalar_one_or_none()
        if song is None:
            return
        if title and not song.title:
            song.title = title[:512]
        if artist:
            song.artist = artist[:512]
        if cover_url:
            song.cover_url = cover_url
        db.flush()


def _copy_upload(source_ref: str, out_dir: Path) -> Path:
    src = Path(source_ref)
    ext = src.suffix or ".mp3"
    dest = out_dir / f"original{ext}"
    shutil.copy2(src, dest)
    return dest
