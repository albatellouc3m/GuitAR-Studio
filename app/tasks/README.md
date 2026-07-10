# 🎛️ app/tasks — Tareas de Celery

Tareas que forman el pipeline de análisis de audio, encadenadas una tras otra: `download.py` → `separate.py` → `chords.py` → `midi.py` → `persist.py`. También incluye `fork.py`, `chunk_preview.py`, `preview.py`, `tab_layout.py` y `chord_dictionary.py` como apoyo.

## ⚠️ Regla de oro: síncrono vs. asíncrono (AR-2)

**El cuerpo de una tarea de Celery siempre debe ser `def` normal, nunca `async def`.**

### ¿Por qué?

Los workers de Celery corren en su propio proceso, con un bucle de eventos síncrono. Si defines una tarea como `async def`, Celery devuelve el *coroutine* sin ejecutarlo — la tarea parece funcionar (no da error) pero en realidad **no hace nada**. Es un bug silencioso y difícil de detectar.

### ✅ Correcto

```python
from app.celery_app import celery
from app.db.session_sync import SyncSession

@celery.task(name="app.tasks.download.download_audio")
def download_audio(url: str, song_id: str) -> dict:
    # aquí las operaciones bloqueantes son totalmente normales
    return {"audio_path": "/tmp/guitarra/...", "song_id": song_id}
```

### ❌ Prohibido

```python
@celery.task
async def download_audio(url: str, song_id: str) -> dict:  # ← NO HACER ESTO
    ...
```

### 🗄️ Acceso a la base de datos dentro de una tarea

Los workers usan `app.db.session_sync` (driver **síncrono**, psycopg), nunca `app.db.session` (driver async, asyncpg):

```python
from app.db.session_sync import SyncSession

def my_task(ctx: dict) -> dict:
    with SyncSession() as session:
        repo = SyncAnalysisRepo(session)
        repo.update_step(ctx["analysis_id"], "running")
    return ctx
```
