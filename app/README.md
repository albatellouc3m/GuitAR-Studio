# ⚙️ app — Backend

Código fuente de la API (FastAPI). `main.py` arranca la aplicación y conecta todas las piezas; `celery_app.py` configura la cola de tareas que ejecuta el pipeline de audio.

| Carpeta | Qué hace |
|---|---|
| 🌐 [`api/`](api) | Rutas HTTP de la API (versión `v1`) |
| 🔐 [`core/`](core) | Configuración, seguridad (JWT), dependencias, almacenamiento |
| 🗄️ [`db/`](db) | Modelos y conexión a la base de datos |
| 📚 [`learning/`](learning) | Módulo de aprendizaje guiado (lecciones, validación de acordes, progreso) |
| 🗃️ [`repositories/`](repositories) | Acceso a datos (una clase por entidad) |
| 📦 [`schemas/`](schemas) | Formas de los datos que entran/salen de la API |
| 🧠 [`services/`](services) | Lógica de negocio |
| 🎛️ [`tasks/`](tasks) | Tareas de Celery del pipeline de análisis de audio |
| 🧰 [`utils/`](utils) | Utilidades sueltas |
| 🕸️ [`web/`](web) | Endpoint de demo antiguo, ya no forma parte de la API principal |
