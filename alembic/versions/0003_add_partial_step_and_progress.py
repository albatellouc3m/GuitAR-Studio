"""add_partial_step_and_progress

Revision ID: 0003
Revises: 0002
Create Date: 2026-05-05

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Replace the step CHECK constraint to include 'partial'
    op.drop_constraint("ck_analyses_step", "analyses", type_="check")
    _STEPS = (
        "'pending','downloading','separating','analyzing','extracting','done','failed','partial'"
    )
    op.create_check_constraint(
        "ck_analyses_step",
        "analyses",
        f"step IN ({_STEPS})",
    )

    # Add progress column (0-100, default 0)
    op.add_column(
        "analyses",
        sa.Column("progress", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("analyses", "progress")
    _STEPS_OLD = "'pending','downloading','separating','analyzing','extracting','done','failed'"
    op.drop_constraint("ck_analyses_step", "analyses", type_="check")
    op.create_check_constraint(
        "ck_analyses_step",
        "analyses",
        f"step IN ({_STEPS_OLD})",
    )
