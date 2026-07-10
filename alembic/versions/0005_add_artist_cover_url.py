"""add_artist_cover_url

Revision ID: 0005
Revises: 0004
Create Date: 2026-05-11
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("songs", sa.Column("artist", sa.String(512), nullable=True))
    op.add_column("songs", sa.Column("cover_url", sa.String(2048), nullable=True))


def downgrade() -> None:
    op.drop_column("songs", "cover_url")
    op.drop_column("songs", "artist")
