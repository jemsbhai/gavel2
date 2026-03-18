from sqlalchemy import Column, Integer, String, Float, JSON
from sqlalchemy.orm import relationship
from models.base import Base

class Track(Base):
    __tablename__ = "track"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False, unique=True)
    description = Column(String(500), nullable=False, default="")
    criteria = Column(JSON, nullable=False, default=list)
    pairwise_weight = Column(Float, nullable=False, default=0.5)
    criteria_weight = Column(Float, nullable=False, default=0.5)
    items = relationship("Item", back_populates="track")
    annotators = relationship("Annotator", back_populates="track")
