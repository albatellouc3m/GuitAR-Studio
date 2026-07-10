# 🔐 app/core

Piezas transversales que usa el resto de la aplicación.

| Archivo | Qué hace |
|---|---|
| ⚙️ `config.py` | Carga la configuración desde las variables de entorno |
| 🔑 `security.py` | Hash de contraseñas y firma/verificación de JWT |
| 🧩 `dependencies.py` | Dependencias inyectables de FastAPI (sesión de BD, usuario actual...) |
| 💾 `storage.py` | Lectura/escritura de los archivos de audio en `STORAGE_ROOT` |
