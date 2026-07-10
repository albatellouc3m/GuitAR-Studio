import json
import logging
import re
import urllib.parse
import urllib.request

logger = logging.getLogger(__name__)

_YT_ID_RE = re.compile(
    r"(?:youtube\.com/(?:watch\?.*v=|shorts/|embed/)|youtu\.be/)([A-Za-z0-9_-]{11})"
)


def youtube_thumbnail_url(source_url: str) -> str | None:
    """Return the best-effort YouTube thumbnail URL for a given video URL."""
    m = _YT_ID_RE.search(source_url or "")
    if not m:
        return None
    vid = m.group(1)
    return f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"


def fetch_cover_url(title: str, artist: str | None = None) -> str | None:
    """Query iTunes Search API and return a 600x600 artwork URL, or None."""
    term = f"{title} {artist}".strip() if artist else title
    params = urllib.parse.urlencode({
        "term": term,
        "entity": "musicTrack",
        "limit": "1",
        "country": "us",
    })
    req_url = f"https://itunes.apple.com/search?{params}"
    try:
        with urllib.request.urlopen(req_url, timeout=8) as resp:
            data = json.loads(resp.read())
        results = data.get("results", [])
        if not results:
            return None
        artwork = results[0].get("artworkUrl100", "")
        if not artwork:
            return None
        return artwork.replace("100x100bb", "600x600bb")
    except Exception as exc:
        logger.warning("iTunes cover fetch failed title=%r artist=%r: %s", title, artist, exc)
        return None
