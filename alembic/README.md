# 🗄️ alembic

Configuración de **Alembic**, la herramienta que gestiona las migraciones de la base de datos PostgreSQL (crear/modificar tablas de forma controlada y versionada).

| Archivo | Para qué sirve |
|---|---|
| `env.py` | Configura la conexión síncrona usada para aplicar migraciones |
| `script.py.mako` | Plantilla que se usa al generar una migración nueva |
| [`versions/`](versions) | Historial real de migraciones aplicadas |

▶️ Aplicar migraciones:
```bash
uv run alembic upgrade head
```
