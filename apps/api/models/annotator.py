from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, Float, DateTime, ForeignKey, Table
from sqlalchemy.orm import relationship
from models.base import Base
from core import crowd_bt

ignore_table = Table("ignore", Base.metadata,
    Column("annotator_id", Integer, ForeignKey("annotator.id")),
    Column("item_id", Integer, ForeignKey("item.id")))

class Annotator(Base):
    __tablename__ = "annotator"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    email = Column(String(120), nullable=False)
    active = Column(Boolean, default=True, nullable=False)
    read_welcome = Column(Boolean, default=False, nullable=False)
    description = Column(String(500), nullable=False, default="")
    secret = Column(String(32), unique=True, nullable=False)
    next_id = Column(Integer, ForeignKey("item.id"), nullable=True)
    next = relationship("Item", foreign_keys="Annotator.next_id", uselist=False)
    prev_id = Column(Integer, ForeignKey("item.id"), nullable=True)
    prev = relationship("Item", foreign_keys="Annotator.prev_id", uselist=False)
    updated = Column(DateTime, nullable=True)
    track_id = Column(Integer, ForeignKey("track.id"), nullable=True)
    track = relationship("Track", back_populates="annotators")
    ignore = relationship("Item", secondary=ignore_table)
    alpha = Column(Float, default=crowd_bt.ALPHA_PRIOR, nullable=False)
    beta = Column(Float, default=crowd_bt.BETA_PRIOR, nullable=False)

    def update_next(self, new_next):
        if new_next is not None:
            new_next.prioritized = False
            self.updated = datetime.utcnow()
        self.next = new_next
