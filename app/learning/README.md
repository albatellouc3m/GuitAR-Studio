# 📚 app/learning

Módulo de aprendizaje guiado: lecciones, niveles y validación de acordes tocados por el usuario. Va separado del pipeline de análisis de audio.

| Archivo | Qué hace |
|---|---|
| 📋 `models.py` | Modelos de lecciones, niveles, insignias y progreso |
| 📦 `schemas.py` | Formas de los datos de la API de aprendizaje |
| 🌐 `router.py` | Endpoints del módulo |
| 🧠 `service.py` | Lógica de negocio (progreso, insignias) |
| 🎸 `chord_validator.py` | Comprueba si el acorde tocado/grabado coincide con el esperado |
| 🌱 `seed.py` | Carga el contenido inicial de lecciones en la base de datos |
