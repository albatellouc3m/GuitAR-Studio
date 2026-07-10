FROM python:3.13-slim

# Install uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

# Copy dependency files first for layer caching
COPY pyproject.toml uv.lock* ./

# Install dependencies (no dev group in production)
RUN uv sync --no-dev --frozen 2>/dev/null || uv sync --no-dev

# Install audio deps for chord validation (separate to avoid lockfile conflicts with madmom/torch)
RUN uv pip install librosa soundfile

# Copy application source
COPY app/ ./app/
COPY alembic/ ./alembic/
COPY alembic.ini ./

EXPOSE 8000

# Default command — overridden per service in docker-compose.yml
CMD ["uv", "run", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
