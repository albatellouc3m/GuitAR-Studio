# 🧠 app/services

Lógica de negocio. Las rutas llaman a estos servicios, que a su vez usan los repositorios y (en el caso de las canciones) lanzan la cadena de tareas de Celery.

| Archivo | Qué hace |
|---|---|
| 🔐 `auth_service.py` | Registro e inicio de sesión |
| 🎵 `song_service.py` | Envío de una canción, arranca el pipeline de análisis |
| 📊 `analysis_service.py` | Consulta de estado y resultados de un análisis |
