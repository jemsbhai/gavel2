from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


class TrackCreate(BaseModel):
    name: str; description: str = ""; criteria: List[str] = []
    pairwise_weight: float = Field(0.5, ge=0.0, le=1.0)
    criteria_weight: float = Field(0.5, ge=0.0, le=1.0)
    @field_validator("criteria_weight")
    @classmethod
    def weights_sum_to_one(cls, v, info):
        if abs(info.data.get("pairwise_weight", 0.5) + v - 1.0) > 1e-6:
            raise ValueError("weights must sum to 1.0")
        return v

class TrackUpdate(BaseModel):
    name: Optional[str] = None; description: Optional[str] = None
    criteria: Optional[List[str]] = None
    pairwise_weight: Optional[float] = Field(None, ge=0.0, le=1.0)
    criteria_weight: Optional[float] = Field(None, ge=0.0, le=1.0)

class TrackOut(BaseModel):
    id: int; name: str; description: str; criteria: List[str]
    pairwise_weight: float; criteria_weight: float
    model_config = {"from_attributes": True}

class ItemCreate(BaseModel):
    name: str; location: str; description: str = ""; track_id: Optional[int] = None

class ItemUpdate(BaseModel):
    name: Optional[str] = None; location: Optional[str] = None
    description: Optional[str] = None; active: Optional[bool] = None
    prioritized: Optional[bool] = None; track_id: Optional[int] = None

class ItemOut(BaseModel):
    id: int; name: str; location: str; description: str
    active: bool; prioritized: bool; mu: float; sigma_sq: float
    track_id: Optional[int] = None
    model_config = {"from_attributes": True}

class ItemMinimal(BaseModel):
    id: int; name: str; location: str; description: str
    model_config = {"from_attributes": True}

class AnnotatorCreate(BaseModel):
    name: str; email: str; description: str = ""; track_id: Optional[int] = None

class AnnotatorOut(BaseModel):
    id: int; name: str; email: str; description: str
    active: bool; read_welcome: bool; alpha: float; beta: float
    track_id: Optional[int] = None; next_id: Optional[int] = None
    prev_id: Optional[int] = None; updated: Optional[datetime] = None
    model_config = {"from_attributes": True}

class VotePayload(BaseModel):
    prev_id: int; next_id: int; action: str

class BeginPayload(BaseModel):
    item_id: int; action: str

class CriteriaScorePayload(BaseModel):
    item_id: int; scores: Dict[str, float]
    @field_validator("scores")
    @classmethod
    def validate_scores(cls, v):
        for k, val in v.items():
            if not (1.0 <= val <= 10.0):
                raise ValueError(f"Score for '{k}' must be 1-10")
        return v

class JudgeState(BaseModel):
    annotator: AnnotatorOut; prev: Optional[ItemMinimal] = None
    next: Optional[ItemMinimal] = None; is_closed: bool = False
    is_disabled: bool = False; needs_welcome: bool = False
    track: Optional[TrackOut] = None

class RankedItem(BaseModel):
    rank: int; item_id: int; name: str; location: str
    bt_mu: float; bt_sigma_sq: float
    mean_criteria_score: Optional[float] = None
    criteria_breakdown: Dict[str, Optional[float]] = {}
    final_score: float; num_decisions: int; num_views: int

class TokenOut(BaseModel):
    access_token: str; token_type: str = "bearer"; annotator: AnnotatorOut

class AdminStats(BaseModel):
    total_items: int; active_items: int; total_judges: int
    active_judges: int; total_votes: int; total_criteria_scores: int; is_closed: bool

class BulkImportResult(BaseModel):
    created: int; errors: List[str] = []
