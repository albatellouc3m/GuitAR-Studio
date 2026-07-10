const YT_ID_RE = /(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

export function resolveCoverUrl(coverUrl: string | null | undefined, songUrl: string | null | undefined): string | null {
  if (coverUrl) return coverUrl;
  if (!songUrl) return null;
  const m = YT_ID_RE.exec(songUrl);
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : null;
}
