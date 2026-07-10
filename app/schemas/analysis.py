from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, computed_field, field_validator


class ChordEntry(BaseModel):
    time_ms: int
    chord: str
    chord_label: str
    frets: list[int]
    capo: int
    duration_ms: int


class MelodyNote(BaseModel):
    time_ms: int
    duration_ms: int
    note: str
    midi_pitch: int
    string: int
    fret: int


class RiffPattern(BaseModel):
    fret_pattern: list[int]
    occurrences: int
    pattern_length: int


class AnalysisResult(BaseModel):
    bpm: float
    key: str
    duration_ms: int
    is_preview: bool = False
    preview_duration_sec: float | None = None
    preview_analyzed_sec: float | None = None
    chords: list[ChordEntry] = []
    melody: list[MelodyNote] = []
    riff_pattern: RiffPattern | None = None
    stems: dict[str, str] = {}
    midi_path: str | None = None
    model: str = ""


class AnalysisStreamEvent(BaseModel):
    id: str
    step: str
    progress: int
    error: str | None = None
    result: AnalysisResult | None = None


class AnalysisOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    song_id: UUID
    step: str
    progress: int = 0
    error: str | None = None
    result: AnalysisResult | None = None
    created_at: datetime

    @field_validator('result', mode='before')
    @classmethod
    def coerce_result(cls, v: object) -> AnalysisResult | None:
        if v is None:
            return None
        if isinstance(v, AnalysisResult):
            return v
        if isinstance(v, dict):
            try:
                return AnalysisResult.model_validate(v)
            except Exception:
                return None
        return None

    @computed_field
    @property
    def status(self) -> str:
        return self.step

    @computed_field
    @property
    def error_text(self) -> str | None:
        return self.error
