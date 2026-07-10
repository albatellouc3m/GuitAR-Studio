<div align="center">

<img src="frontend/src/assets/images/logo.svg" alt="GuitAR Studio logo" width="140" />

# 🎸 GuitAR Studio

### Aprende guitarra con Realidad Aumentada

**Sube una canción, y GuitAR Studio te dice qué acordes tocar — en tiempo real, sobre tu propia guitarra, en AR.**

[![Python](https://img.shields.io/badge/Python-3.13%20%2F%203.11-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Celery](https://img.shields.io/badge/Celery-5.4-37814A?logo=celery&logoColor=white)](https://docs.celeryq.dev/)
[![React Native](https://img.shields.io/badge/React%20Native-0.75-61DAFB?logo=react&logoColor=white)](https://reactnative.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Status](https://img.shields.io/badge/status-TFG%20en%20desarrollo-orange)]()

</div>

---

## 🤔 ¿Qué es GuitAR Studio?

GuitAR Studio es una aplicación móvil que **convierte cualquier canción en una clase de guitarra**.

Le das una canción (una URL o un archivo de audio) y, por detrás, un pipeline de audio automático:

1. 🎧 **separa la pista** en batería, bajo y "resto" (voz descartada),
2. 🎼 **detecta los acordes** que suenan segundo a segundo,
3. 🎹 **transcribe la melodía principal a MIDI**.

Con eso, la app te muestra **en Realidad Aumentada, sobre el mástil de tu propia guitarra**, dónde poner los dedos para cada acorde — sincronizado con la canción mientras suena. Además incluye un **afinador en tiempo real** y un **modo de aprendizaje guiado** con lecciones, progreso y insignias.

Es un proyecto de Trabajo Fin de Grado (TFG) — pensado para que cualquiera, sin conocimientos técnicos, pueda entender qué hace y, si quiere, ponerlo en marcha en su propio ordenador.

---

## ✨ Funcionalidades principales

| | Funcionalidad | Descripción |
|---|---|---|
| 🎵 | **Análisis automático de canciones** | Pega una URL (YouTube, etc.) o sube un audio y la app extrae acordes y melodía sola |
| 🕶️ | **Visor de acordes en AR** | Ve el diagrama del acorde proyectado sobre el mástil real de tu guitarra, con la cámara |
| 🎼 | **Tablatura sincronizada** | La transcripción MIDI se muestra como tablatura, sincronizada con la reproducción |
| 🎚️ | **Afinador en tiempo real** | Detección de tono por micrófono, para afinar antes de tocar |
| 📚 | **Modo aprendizaje** | Lecciones guiadas por niveles, con validación de acordes tocados y sistema de insignias |
| 👤 | **Cuentas de usuario** | Registro/login, biblioteca personal de canciones analizadas y progreso guardado |

---

## 🧠 Cómo funciona por dentro

```mermaid
flowchart LR
    U[📱 App móvil] -- "URL o audio" --> A[⚙️ API FastAPI]
    A -- encola --> Q[(🐇 Redis)]
    Q --> W1[⬇️ Descargar audio]
    W1 --> W2[🎧 Separar pistas<br/>Demucs]
    W2 --> W3[🎼 Detectar acordes<br/>librosa]
    W3 --> W4[🎹 Extraer MIDI<br/>Basic Pitch]
    W4 --> DB[(🐘 PostgreSQL)]
    DB -- resultado --> A
    A -- "acordes + tab + AR" --> U
```

Cada paso del pipeline es una tarea independiente de **Celery**, encadenada, que se ejecuta en segundo plano — la app puede seguir el progreso en tiempo real mientras se procesa la canción.

> 📖 Diagrama técnico completo y detalle de cada etapa en [Audio pipeline en detalle](#-audio-pipeline-en-detalle) más abajo.

---

## 🗂️ Estructura del proyecto

Es un **monorepo** con dos aplicaciones que comparten la misma API:

```
mi-tfg/
├── app/            ⚙️  Backend — FastAPI + Celery (pipeline de audio)
├── alembic/         🗄️  Migraciones de base de datos
├── frontend/        📱  App móvil — React Native + AR
├── docker-compose.yml   🐳 Levanta todo con un solo comando
└── Dockerfile / Dockerfile.worker
```

📌 Cada subcarpeta de `app/` y `frontend/src/` tiene su propio `README.md` explicando qué contiene — útil para navegar el código.

---

## 🛠️ Stack tecnológico

<table>
<tr><td valign="top">

**Backend**
- 🐍 Python (FastAPI, SQLAlchemy async)
- 🗄️ PostgreSQL 16
- 🐇 Redis + Celery (cola de tareas)
- 🎧 Demucs, librosa, Basic Pitch, yt-dlp (audio)
- 🔐 JWT + bcrypt (autenticación)
- 📦 [uv](https://github.com/astral-sh/uv) (gestor de dependencias)

</td><td valign="top">

**Frontend**
- 📱 React Native + TypeScript
- 🕶️ `@viro-community/react-viro` (Realidad Aumentada)
- 🧭 React Navigation
- 🌐 Axios

</td></tr>
</table>

---

## 🚀 Puesta en marcha rápida (Docker)

**Lo único que necesitas: [Docker](https://docs.docker.com/get-docker/) instalado.** Docker se encarga de levantar la base de datos, la cola de tareas, la API y los workers de audio — no hace falta instalar Python ni nada más para probar el backend.

```bash
# 1. Clona el repositorio
git clone <repo-url>
cd mi-tfg

# 2. Crea tu archivo de configuración local
cp .env.example .env
# Abre .env y cambia SECRET_KEY por uno real, por ejemplo:
python3 -c "import secrets; print(secrets.token_hex(32))"

# 3. Levanta todo (base de datos, colas, API y workers)
docker compose up --build
```

Eso es todo 🎉 — al arrancar, el contenedor de la API aplica las migraciones y carga las lecciones de ejemplo automáticamente.

Comprueba que está vivo:

```bash
curl http://localhost:8001/health   # ¿está viva la API?
curl http://localhost:8001/ready    # ¿están listas la BD y Redis?
```

Para parar todo: `docker compose down` (añade `-v` para además borrar los datos y empezar de cero).

<details>
<summary>🧑‍💻 <b>Desarrollo del backend sin Docker</b> (para quien quiera tocar código)</summary>

```bash
uv sync                              # instala dependencias (grupo dev)
docker compose up postgres redis -d  # solo la infra
uv run alembic upgrade head          # aplica migraciones
uv run python -m app.learning.seed   # (opcional) carga lecciones de ejemplo
uv run uvicorn app.main:app --reload # arranca la API con autoreload
```

```bash
uv run ruff check .    # lint
uv run ruff format .   # formatear código
```

Para crear una migración nueva tras cambiar los modelos:

```bash
uv run alembic revision --autogenerate -m "descripción del cambio"
uv run alembic upgrade head
```

> ⚠️ Las dependencias de audio (`demucs`, `basic-pitch`, `tensorflow`) requieren **Python 3.11** y no se instalan con `uv sync` en Python 3.13. Solo se ejecutan dentro de los contenedores `worker`/`worker-heavy` (`Dockerfile.worker`). Para correr el pipeline completo fuera de Docker, usa un entorno Python 3.11 con `uv sync --group audio`.

</details>

---

## 📱 App móvil (frontend)

```bash
cd frontend
npm install

# Solo en macOS, para iOS
cd ios && pod install && cd ..

npm start           # arranca Metro (déjalo corriendo en su propia terminal)
npm run android      # compila y ejecuta en emulador/dispositivo Android
npm run ios           # compila y ejecuta en simulador/dispositivo iOS
```

Para que la app hable con tu backend local, ajusta la URL base en [`frontend/src/api/client.ts`](frontend/src/api/client.ts):
- Emulador Android → `http://10.0.2.2:8001`
- Simulador iOS → `http://localhost:8001`

```bash
npm run lint    # eslint
npm test        # tests con Jest
```

📖 Detalle completo de pantallas, componentes y hooks en [`frontend/README.md`](frontend/README.md).

---

## ⚙️ Variables de entorno

Copia `.env.example` a `.env` y ajusta lo que necesites:

| Variable | Para qué sirve | Valor de ejemplo |
|----------|-----------------|-------------------|
| `SECRET_KEY` | Firma los tokens JWT — **genera uno real, nunca uses el de ejemplo** | *(generar con `secrets.token_hex(32)`)* |
| `DATABASE_URL` | Conexión async a PostgreSQL (la usa la API) | `postgresql+asyncpg://guitarstudio:guitarstudio@localhost:5432/guitarstudio` |
| `DATABASE_URL_SYNC` | Conexión síncrona a PostgreSQL (la usan Celery y Alembic) | `postgresql+psycopg://guitarstudio:guitarstudio@localhost:5432/guitarstudio` |
| `REDIS_URL` | Cola de tareas / broker de Celery | `redis://localhost:6379/0` |
| `STORAGE_ROOT` / `UPLOAD_DIR` | Dónde se guardan los audios procesados | `/data`, `/data/uploads` |
| `LEAD_STEM` | Qué pista de audio se usa para extraer el MIDI (`drums`, `bass` u `other`) | `other` |
| `JWT_ALG`, `ACCESS_TOKEN_EXPIRE_MIN` | Configuración fina de los tokens de sesión | `HS256`, `1440` (min) |

🔒 `.env` nunca se sube al repositorio (está en `.gitignore`) — solo `.env.example`, con valores de ejemplo.

---

## 📡 API — endpoints principales

| Método | Ruta | Auth | Qué hace |
|--------|------|:---:|-----------|
| `POST` | `/api/v1/auth/register` | — | Crear cuenta |
| `POST` | `/api/v1/auth/login` | — | Iniciar sesión, devuelve un token |
| `POST` | `/api/v1/songs/` | 🔒 | Enviar una canción (URL o archivo) a analizar |
| `GET` | `/api/v1/analysis/{id}` | 🔒 | Consultar el progreso / resultado del análisis |
| `GET`/`POST` | `/api/v1/learning/...` | 🔒 | Lecciones, progreso, validación de acordes, insignias |
| `GET` | `/health` / `/ready` | — | Comprobación de salud del servicio |

<details>
<summary>Ejemplo: enviar una canción y consultar el resultado</summary>

```bash
# Enviar una URL para analizar
curl -X POST http://localhost:8001/api/v1/songs/ \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com/audio.mp3"}'
# → {"analysis_id": "<uuid>", "status": "pending"}

# Consultar el estado
curl http://localhost:8001/api/v1/analysis/<analysis_id> \
  -H "Authorization: Bearer <token>"
```

Respuesta cuando termina:
```json
{
  "id": "<uuid>",
  "status": "done",
  "result": {
    "stems": {"drums": "/data/...", "bass": "/data/...", "other": "/data/..."},
    "chords": [{"start": 0.0, "end": 0.5, "chord": "Cmaj"}],
    "midi_path": "/data/..."
  }
}
```

</details>

---

## 🔬 Audio pipeline en detalle

```mermaid
flowchart TD
    A["🔗 URL o archivo subido"] --> B["⬇️ download_audio<br/><small>yt-dlp o copia el archivo</small>"]
    B --> C["🎧 separate_stems<br/><small>Demucs (htdemucs) → batería / bajo / resto / voz</small>"]
    C --> D["🎼 detect_chords<br/><small>librosa chroma + similitud coseno → 24 acordes posibles</small>"]
    D --> E["🎹 extract_midi<br/><small>Basic Pitch sobre la pista LEAD_STEM</small>"]
    E --> F["💾 save_results<br/><small>Guarda el resultado en PostgreSQL</small>"]
```

Cada bloque es una tarea de Celery independiente y encadenada (ver [`app/tasks/`](app/tasks)); los cuerpos de las tareas son siempre `def` normal, nunca `async def` — el porqué está explicado en [`app/tasks/README.md`](app/tasks/README.md).

---

## ⚠️ Limitaciones conocidas

- **Python 3.11 vs 3.13**: `tensorflow < 2.15.1` obliga a que el worker de audio use Python 3.11 (`Dockerfile.worker`), mientras la API corre en Python 3.13.
- **Demucs está archivado** en su repositorio original — el proyecto puede necesitar un fork o alternativa en el futuro.
- **La pista "resto" no es solo guitarra**: Demucs separa batería/bajo/voz, pero "resto" puede incluir teclados, sintetizadores, etc. en canciones con más instrumentos.
- **Uso de yt-dlp**: el servicio descarga audio de URLs públicas; el uso debe respetar los términos del servicio de origen y la legislación de derechos de autor aplicable — proyecto con fines académicos/educativos.

---

## 📄 Licencia

Proyecto desarrollado como Trabajo Fin de Grado (TFG). Sin licencia definida todavía — todos los derechos reservados por el autor salvo que se indique lo contrario.
