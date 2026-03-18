from sqlalchemy import Column, String, select
from sqlalchemy.ext.asyncio import AsyncSession
from models.base import Base

class Setting(Base):
    __tablename__ = "setting"
    key = Column(String(64), primary_key=True)
    value = Column(String(256), nullable=False, default="")
    CLOSED = "closed"; TRUE = "true"; FALSE = "false"

    @classmethod
    async def value_of(cls, key: str, db: AsyncSession):
        result = await db.execute(select(cls).where(cls.key == key))
        row = result.scalar_one_or_none()
        return row.value if row else None

    @classmethod
    async def set(cls, key: str, value: str, db: AsyncSession):
        result = await db.execute(select(cls).where(cls.key == key))
        row = result.scalar_one_or_none()
        if row: row.value = value
        else: db.add(cls(key=key, value=value))
