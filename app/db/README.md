# 🗄️ app/db

Configuración de SQLAlchemy y modelos de la base de datos.

| Archivo | Qué hace |
|---|---|
| 🧱 `base.py` | Clase base declarativa de SQLAlchemy |
| 📋 `models.py` | Modelos ORM: usuarios, canciones, análisis |
| ⚡ `session.py` | Sesión **asíncrona** (asyncpg) — la usa la API |
| 🐢 `session_sync.py` | Sesión **síncrona** (psycopg) — la usan las tareas de Celery |
