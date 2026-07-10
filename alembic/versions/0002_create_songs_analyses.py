"""create_songs_analyses

Revision ID: 0002
Revises: 0001
Create Date: 2026-05-01

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "songs",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "owner_id",
            sa.String(36),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("source_kind", sa.String(16), nullable=False),
        sa.Column("source_url", sa.String(2048), nullable=True),
        sa.Column("title", sa.String(512), nullable=True),
        sa.Column("audio_path", sa.String(1024), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.CheckConstraint("source_kind IN ('url', 'upload')", name="ck_songs_source_kind"),
    )
    op.create_index("ix_songs_owner_id", "songs", ["owner_id"])

    op.create_table(
        "analyses",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "song_id",
            sa.String(36),
            sa.ForeignKey("songs.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("step", sa.String(16), nullable=False, server_default="pending"),
        sa.Column("error", sa.String(512), nullable=True),
        sa.Column("result", sa.JSON, nullable=True),
        sa.Column("celery_task_id", sa.String(64), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.CheckConstraint(
            "step IN ("
            "'pending','downloading','separating','analyzing','extracting','done','failed')",
            name="ck_analyses_step",
        ),
    )
    op.create_index("ix_analyses_song_id", "analyses", ["song_id"])
    op.create_index("ix_analyses_song_created", "analyses", ["song_id", "created_at"])


def downgrade() -> None:
    op.drop_index("ix_analyses_song_created", table_name="analyses")
    op.drop_index("ix_analyses_song_id", table_name="analyses")
    op.drop_table("analyses")
    op.drop_index("ix_songs_owner_id", table_name="songs")
    op.drop_table("songs")
