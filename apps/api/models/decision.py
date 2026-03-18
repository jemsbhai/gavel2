from datetime import datetime
from sqlalchemy import Column, Integer, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from models.base import Base

class Decision(Base):
    __tablename__ = "decision"
    id = Column(Integer, primary_key=True)
    annotator_id = Column(Integer, ForeignKey("annotator.id"), nullable=False)
    annotator = relationship("Annotator", foreign_keys=[annotator_id])
    winner_id = Column(Integer, ForeignKey("item.id"), nullable=False)
    winner = relationship("Item", foreign_keys=[winner_id])
    loser_id = Column(Integer, ForeignKey("item.id"), nullable=False)
    loser = relationship("Item", foreign_keys=[loser_id])
    time = Column(DateTime, default=datetime.utcnow, nullable=False)
