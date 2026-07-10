"""add_chunking_step

Revision ID: 0004
Revises: 0003
Create Date: 2026-05-08

Adds 'chunking' to the ck_analyses_step CHECK constraint so that the
chunk-preview Celery task can persist incremental progress.

Downgrade note:
    Before running ``alembic downgrade 0003`` you MUST first update any
    rows still in the 'chunking' state:

        UPDATE analyses SET step = 'partial' WHERE step = 'chunking';

    Failing to do so will cause the ADD CONSTRAINT statement to raise a
    constraint-violation error.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


_STEPS_NEW = (
    "'pending','downloading','separating','analyzing',"
    "'extracting','done','failed','partial','chunking'"
)

_STEPS_OLD = (
    "'pending','downloading','separating','analyzing','extracting','done','failed','partial'"
)


def upgrade() -> None:
    op.drop_constraint("ck_analyses_step", "analyses", type_="check")
    op.create_check_constraint(
        "ck_analyses_step",
        "analyses",
        f"step IN ({_STEPS_NEW})",
    )


def downgrade() -> None:
    # Guard: any 'chunking' rows must be resolved before downgrading.
    # See module docstring above.
    op.drop_constraint("ck_analyses_step", "analyses", type_="check")
    op.create_check_constraint(
        "ck_analyses_step",
        "analyses",
        f"step IN ({_STEPS_OLD})",
    )
