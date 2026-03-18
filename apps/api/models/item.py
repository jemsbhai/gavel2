from sqlalchemy import Column, Integer, Text, Boolean, Float, ForeignKey, Table
from sqlalchemy.orm import relationship
from models.base import Base
from core import crowd_bt

view_table = Table("view", Base.metadata,
    Column("item_id", Integer, ForeignKey("item.id")),
    Column("annotator_id", Integer, ForeignKey("annotator.id")))

class Item(Base):
    __tablename__ = "item"
    id = Column(Integer, primary_key=True)
    name = Column(Text, nullable=False)
    location = Column(Text, nullable=False)
    description = Column(Text, nullable=False, default="")
    active = Column(Boolean, default=True, nullable=False)
    prioritized = Column(Boolean, default=False, nullable=False)
    track_id = Column(Integer, ForeignKey("track.id"), nullable=True)
    track = relationship("Track", back_populates="items")
    viewed = relationship("Annotator", secondary=view_table)
    criteria_scores = relationship("CriteriaScore", back_populates="item")
    mu = Column(Float, default=crowd_bt.MU_PRIOR, nullable=False)
    sigma_sq = Column(Float, default=crowd_bt.SIGMA_SQ_PRIOR, nullable=False)
