from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from numpy.random import random, shuffle
from core.database import get_db
from core.security import get_annotator_id_from_token
from core import crowd_bt
from core.config import settings
from models.annotator import Annotator, ignore_table
from models.item import Item, view_table
from models.decision import Decision
from models.criteria_score import CriteriaScore
from models.setting import Setting
from schemas import JudgeState, VotePayload, BeginPayload, CriteriaScorePayload, AnnotatorOut, ItemMinimal, TrackOut

router = APIRouter(prefix="/judge", tags=["judge"])


async def _get_annotator(annotator_id: int, db: AsyncSession) -> Annotator:
    result = await db.execute(select(Annotator).where(Annotator.id == annotator_id))
    ann = result.scalar_one_or_none()
    if ann is None:
        raise HTTPException(status_code=404, detail="Annotator not found")
    return ann


async def _is_closed(db: AsyncSession) -> bool:
    return await Setting.value_of(Setting.CLOSED, db) == Setting.TRUE


async def _preferred_items(annotator: Annotator, db: AsyncSession):
    ignored_ids_result = await db.execute(
        select(ignore_table.c.item_id).where(ignore_table.c.annotator_id == annotator.id)
    )
    ignored_ids = {row[0] for row in ignored_ids_result}
    q = select(Item).where(Item.active == True)
    if annotator.track_id is not None:
        q = q.where(Item.track_id == annotator.track_id)
    if ignored_ids:
        q = q.where(~Item.id.in_(ignored_ids))
    result = await db.execute(q)
    available_items = list(result.scalars().all())
    prioritized = [i for i in available_items if i.prioritized]
    items = prioritized if prioritized else available_items
    aresult = await db.execute(select(Annotator).where(Annotator.active == True, Annotator.next_id != None, Annotator.updated != None))
    busy_ids = set()
    for j in aresult.scalars().all():
        if j.id != annotator.id and j.next_id and j.updated:
            if (datetime.utcnow() - j.updated).total_seconds() < settings.timeout_minutes * 60:
                busy_ids.add(j.next_id)
    nonbusy = [i for i in items if i.id not in busy_ids]
    preferred = nonbusy if nonbusy else items
    less_seen = [i for i in preferred if len(i.viewed) < settings.min_views]
    return less_seen if less_seen else preferred


async def _choose_next(annotator: Annotator, db: AsyncSession) -> Optional[Item]:
    items = list(await _preferred_items(annotator, db))
    if not items:
        return None
    shuffle(items)
    if annotator.prev is None or random() < crowd_bt.EPSILON:
        return items[0]
    return max(items, key=lambda i: crowd_bt.expected_information_gain(
        annotator.alpha, annotator.beta,
        annotator.prev.mu, annotator.prev.sigma_sq, i.mu, i.sigma_sq))


async def _maybe_init(annotator: Annotator, db: AsyncSession):
    if annotator.next_id is None:
        annotator.update_next(await _choose_next(annotator, db))


@router.get("/state", response_model=JudgeState)
async def get_state(annotator_id: int = Depends(get_annotator_id_from_token), db: AsyncSession = Depends(get_db)):
    annotator = await _get_annotator(annotator_id, db)
    is_closed = await _is_closed(db)
    track_out = TrackOut.model_validate(annotator.track) if annotator.track else None
    if not annotator.active:
        return JudgeState(annotator=AnnotatorOut.model_validate(annotator), is_disabled=True, track=track_out)
    if is_closed:
        return JudgeState(annotator=AnnotatorOut.model_validate(annotator), is_closed=True, track=track_out)
    if not annotator.read_welcome:
        return JudgeState(annotator=AnnotatorOut.model_validate(annotator), needs_welcome=True, track=track_out)
    await _maybe_init(annotator, db)
    await db.commit()
    await db.refresh(annotator)
    prev = ItemMinimal.model_validate(annotator.prev) if annotator.prev else None
    nxt = ItemMinimal.model_validate(annotator.next) if annotator.next else None
    return JudgeState(annotator=AnnotatorOut.model_validate(annotator), prev=prev, next=nxt, track=track_out)


@router.post("/welcome")
async def accept_welcome(annotator_id: int = Depends(get_annotator_id_from_token), db: AsyncSession = Depends(get_db)):
    annotator = await _get_annotator(annotator_id, db)
    annotator.read_welcome = True
    await db.commit()
    return {"ok": True}


@router.post("/begin")
async def begin(payload: BeginPayload, annotator_id: int = Depends(get_annotator_id_from_token), db: AsyncSession = Depends(get_db)):
    annotator = await _get_annotator(annotator_id, db)
    if annotator.next_id != payload.item_id:
        raise HTTPException(status_code=409, detail="Item mismatch")
    nxt_item = annotator.next
    if payload.action == "Continue":
        nxt_item.viewed.append(annotator)
        annotator.prev = nxt_item
        annotator.ignore.append(nxt_item)
        annotator.update_next(await _choose_next(annotator, db))
    elif payload.action == "Skip":
        annotator.ignore.append(nxt_item)
        annotator.next = None
    else:
        raise HTTPException(status_code=400, detail="Invalid action")
    await db.commit()
    return {"ok": True}


@router.post("/vote")
async def vote(payload: VotePayload, annotator_id: int = Depends(get_annotator_id_from_token), db: AsyncSession = Depends(get_db)):
    if await _is_closed(db):
        raise HTTPException(status_code=403, detail="Judging is closed")
    annotator = await _get_annotator(annotator_id, db)
    if not annotator.active:
        raise HTTPException(status_code=403, detail="Account disabled")
    if annotator.prev_id != payload.prev_id or annotator.next_id != payload.next_id:
        raise HTTPException(status_code=409, detail="Item ID mismatch")
    if payload.action == "Skip":
        annotator.ignore.append(annotator.next)
    elif payload.action in ("Previous", "Current"):
        if annotator.prev.active and annotator.next.active:
            next_won = payload.action == "Current"
            winner = annotator.next if next_won else annotator.prev
            loser = annotator.prev if next_won else annotator.next
            ua, ub, um_w, us_w, um_l, us_l = crowd_bt.update(
                annotator.alpha, annotator.beta, winner.mu, winner.sigma_sq, loser.mu, loser.sigma_sq)
            annotator.alpha = ua; annotator.beta = ub
            winner.mu = um_w; winner.sigma_sq = us_w
            loser.mu = um_l; loser.sigma_sq = us_l
            db.add(Decision(annotator_id=annotator.id, winner_id=winner.id, loser_id=loser.id))
        annotator.next.viewed.append(annotator)
        annotator.prev = annotator.next
        annotator.ignore.append(annotator.prev)
    else:
        raise HTTPException(status_code=400, detail="Invalid action")
    annotator.update_next(await _choose_next(annotator, db))
    await db.commit()
    return {"ok": True}


@router.post("/score")
async def submit_criteria_score(payload: CriteriaScorePayload, annotator_id: int = Depends(get_annotator_id_from_token), db: AsyncSession = Depends(get_db)):
    annotator = await _get_annotator(annotator_id, db)
    if not annotator.active:
        raise HTTPException(status_code=403, detail="Account disabled")
    if annotator.track and annotator.track.criteria:
        invalid = set(payload.scores.keys()) - set(annotator.track.criteria)
        if invalid:
            raise HTTPException(status_code=400, detail=f"Unknown criteria: {invalid}")
    for criterion, score in payload.scores.items():
        existing = await db.execute(select(CriteriaScore).where(
            CriteriaScore.annotator_id == annotator_id,
            CriteriaScore.item_id == payload.item_id,
            CriteriaScore.criterion == criterion))
        row = existing.scalar_one_or_none()
        if row:
            row.score = score; row.time = datetime.utcnow()
        else:
            db.add(CriteriaScore(annotator_id=annotator_id, item_id=payload.item_id, criterion=criterion, score=score))
    await db.commit()
    return {"ok": True}
