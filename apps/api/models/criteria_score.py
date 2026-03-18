from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from models.base import Base

class CriteriaScore(Base):
    __tablename__ = "criteria_score"
    id = Column(Integer, primary_key=True)
    annotator_id = Column(Integer, ForeignKey("annotator.id"), nullable=False)
    annotator = relationship("Annotator", foreign_keys=[annotator_id])
    item_id = Column(Integer, ForeignKey("item.id"), nullable=False)
    item = relationship("Item", back_populates="criteria_scores")
    criterion = Column(String(120), nullable=False)
    score = Column(Float, nullable=False)
    time = Column(DateTime, default=datetime.utcnow, nullable=False)
