import csv, io
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete
from core.database import get_db
from core.security import verify_admin, gen_secret
from core.config import settings
from core.ranker import compute_rankings, ItemRankData
from models.annotator import Annotator, ignore_table
from models.item import Item, view_table
from models.decision import Decision
from models.criteria_score import CriteriaScore
from models.setting import Setting
from models.track import Track
from schemas import (AnnotatorCreate, AnnotatorOut, ItemCreate, ItemOut, ItemUpdate,
                     TrackCreate, TrackUpdate, TrackOut, AdminStats, BulkImportResult, RankedItem)

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats", response_model=AdminStats)
async def get_stats(_: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    total_items = (await db.execute(select(func.count(Item.id)))).scalar()
    active_items = (await db.execute(select(func.count(Item.id)).where(Item.active == True))).scalar()
    total_judges = (await db.execute(select(func.count(Annotator.id)))).scalar()
    active_judges = (await db.execute(select(func.count(Annotator.id)).where(Annotator.active == True))).scalar()
    total_votes = (await db.execute(select(func.count(Decision.id)))).scalar()
    total_criteria = (await db.execute(select(func.count(CriteriaScore.id)))).scalar()
    is_closed = await Setting.value_of(Setting.CLOSED, db) == Setting.TRUE
    return AdminStats(total_items=total_items, active_items=active_items, total_judges=total_judges,
                      active_judges=active_judges, total_votes=total_votes,
                      total_criteria_scores=total_criteria, is_closed=bool(is_closed))


@router.get("/tracks", response_model=List[TrackOut])
async def list_tracks(_: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    return (await db.execute(select(Track))).scalars().all()

@router.post("/tracks", response_model=TrackOut)
async def create_track(body: TrackCreate, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    track = Track(**body.model_dump()); db.add(track); await db.commit(); await db.refresh(track); return track

@router.patch("/tracks/{track_id}", response_model=TrackOut)
async def update_track(track_id: int, body: TrackUpdate, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    track = (await db.execute(select(Track).where(Track.id == track_id))).scalar_one_or_none()
    if not track: raise HTTPException(404, "Track not found")
    for f, v in body.model_dump(exclude_none=True).items(): setattr(track, f, v)
    await db.commit(); await db.refresh(track); return track

@router.delete("/tracks/{track_id}")
async def delete_track(track_id: int, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    track = (await db.execute(select(Track).where(Track.id == track_id))).scalar_one_or_none()
    if not track: raise HTTPException(404, "Track not found")
    await db.delete(track); await db.commit(); return {"ok": True}


@router.get("/items", response_model=List[ItemOut])
async def list_items(track_id: Optional[int] = None, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    q = select(Item)
    if track_id is not None: q = q.where(Item.track_id == track_id)
    return (await db.execute(q)).scalars().all()

@router.post("/items", response_model=ItemOut)
async def create_item(body: ItemCreate, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    item = Item(**body.model_dump()); db.add(item); await db.commit(); await db.refresh(item); return item

@router.patch("/items/{item_id}", response_model=ItemOut)
async def update_item(item_id: int, body: ItemUpdate, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    item = (await db.execute(select(Item).where(Item.id == item_id))).scalar_one_or_none()
    if not item: raise HTTPException(404, "Item not found")
    for f, v in body.model_dump(exclude_none=True).items(): setattr(item, f, v)
    await db.commit(); await db.refresh(item); return item

@router.delete("/items/{item_id}")
async def delete_item(item_id: int, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    item = (await db.execute(select(Item).where(Item.id == item_id))).scalar_one_or_none()
    if not item: raise HTTPException(404, "Item not found")
    vc = (await db.execute(select(func.count(Decision.id)).where((Decision.winner_id == item_id) | (Decision.loser_id == item_id)))).scalar()
    if vc > 0: raise HTTPException(409, "Cannot delete item with votes. Disable it instead.")
    await db.execute(delete(ignore_table).where(ignore_table.c.item_id == item_id))
    await db.delete(item); await db.commit(); return {"ok": True}

@router.post("/items/bulk", response_model=BulkImportResult)
async def bulk_import_items(file: Optional[UploadFile] = File(None), csv_data: Optional[str] = Form(None),
                             track_id: Optional[int] = Form(None), _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    raw = (await file.read()).decode("utf-8") if file else (csv_data or "")
    if not raw: raise HTTPException(400, "No data provided")
    created = 0; errors = []
    for i, row in enumerate(csv.reader(io.StringIO(raw))):
        row = [c.strip() for c in row if c.strip()]
        if not row: continue
        if len(row) < 2: errors.append(f"Row {i+1}: need name and location"); continue
        db.add(Item(name=row[0], location=row[1], description=row[2] if len(row) > 2 else "",
                    track_id=int(row[3]) if len(row) > 3 else track_id)); created += 1
    await db.commit(); return BulkImportResult(created=created, errors=errors)


@router.get("/annotators", response_model=List[AnnotatorOut])
async def list_annotators(track_id: Optional[int] = None, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    q = select(Annotator)
    if track_id is not None: q = q.where(Annotator.track_id == track_id)
    return (await db.execute(q)).scalars().all()

@router.post("/annotators", response_model=AnnotatorOut)
async def create_annotator(body: AnnotatorCreate, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    ann = Annotator(name=body.name, email=body.email, description=body.description, track_id=body.track_id, secret=gen_secret(32))
    db.add(ann); await db.commit(); await db.refresh(ann); return ann

@router.patch("/annotators/{annotator_id}", response_model=AnnotatorOut)
async def update_annotator(annotator_id: int, body: dict, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    ann = (await db.execute(select(Annotator).where(Annotator.id == annotator_id))).scalar_one_or_none()
    if not ann: raise HTTPException(404, "Not found")
    for f, v in body.items():
        if hasattr(ann, f): setattr(ann, f, v)
    await db.commit(); await db.refresh(ann); return ann

@router.delete("/annotators/{annotator_id}")
async def delete_annotator(annotator_id: int, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    ann = (await db.execute(select(Annotator).where(Annotator.id == annotator_id))).scalar_one_or_none()
    if not ann: raise HTTPException(404, "Not found")
    vc = (await db.execute(select(func.count(Decision.id)).where(Decision.annotator_id == annotator_id))).scalar()
    if vc > 0: raise HTTPException(409, "Cannot delete annotator with votes. Disable instead.")
    await db.execute(delete(ignore_table).where(ignore_table.c.annotator_id == annotator_id))
    await db.delete(ann); await db.commit(); return {"ok": True}

@router.post("/annotators/bulk", response_model=BulkImportResult)
async def bulk_import_annotators(file: Optional[UploadFile] = File(None), csv_data: Optional[str] = Form(None),
                                  track_id: Optional[int] = Form(None), _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    raw = (await file.read()).decode("utf-8") if file else (csv_data or "")
    if not raw: raise HTTPException(400, "No data provided")
    created = 0; errors = []; annotators = []
    for i, row in enumerate(csv.reader(io.StringIO(raw))):
        row = [c.strip() for c in row]
        if not row or not row[0]: continue
        if len(row) < 2: errors.append(f"Row {i+1}: need name and email"); continue
        ann = Annotator(name=row[0], email=row[1], description=row[2] if len(row) > 2 else "",
                        track_id=track_id, secret=gen_secret(32))
        db.add(ann); annotators.append(ann); created += 1
    await db.commit()
    if not settings.disable_email and settings.resend_api_key:
        for ann in annotators: await _send_invite(ann)
    return BulkImportResult(created=created, errors=errors)

async def _send_invite(annotator: Annotator):
    try:
        import httpx
        link = f"{settings.frontend_url}/login/{annotator.secret}"
        async with httpx.AsyncClient() as client:
            await client.post("https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {settings.resend_api_key}"},
                json={"from": settings.email_from, "to": annotator.email,
                      "subject": "Welcome to Gavel 2.0", "text": f"Hi {annotator.name},\n\nYour link: {link}"},
                timeout=5)
    except Exception: pass


@router.post("/settings/close")
async def close_judging(_: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    await Setting.set(Setting.CLOSED, Setting.TRUE, db); await db.commit(); return {"closed": True}

@router.post("/settings/open")
async def open_judging(_: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    await Setting.set(Setting.CLOSED, Setting.FALSE, db); await db.commit(); return {"closed": False}


@router.get("/rankings", response_model=List[RankedItem])
async def get_rankings(track_id: Optional[int] = None, _: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    q = select(Item).where(Item.active == True)
    if track_id is not None: q = q.where(Item.track_id == track_id)
    items = (await db.execute(q)).scalars().all()
    decisions = (await db.execute(select(Decision))).scalars().all()
    dec_counts: dict = {}
    for d in decisions:
        dec_counts[d.winner_id] = dec_counts.get(d.winner_id, 0) + 1
        dec_counts[d.loser_id] = dec_counts.get(d.loser_id, 0) + 1
    all_cs = (await db.execute(select(CriteriaScore))).scalars().all()
    cs_map: dict = {}
    for cs in all_cs:
        cs_map.setdefault(cs.item_id, {}).setdefault(cs.criterion, []).append(cs.score)
    pw, cw = 0.5, 0.5
    if track_id:
        track = (await db.execute(select(Track).where(Track.id == track_id))).scalar_one_or_none()
        if track: pw, cw = track.pairwise_weight, track.criteria_weight
    rank_data = [ItemRankData(item_id=i.id, name=i.name, location=i.location, bt_mu=i.mu, bt_sigma_sq=i.sigma_sq,
                              criteria_scores=cs_map.get(i.id, {}), num_decisions=dec_counts.get(i.id, 0),
                              num_views=len(i.viewed)) for i in items]
    return [RankedItem(**r) for r in compute_rankings(rank_data, pw, cw)]


@router.get("/export/items.csv")
async def export_items(_: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    items = (await db.execute(select(Item).order_by(Item.mu.desc()))).scalars().all()
    out = io.StringIO(); w = csv.writer(out)
    w.writerow(["ID","Name","Location","Description","Mu","SigmaSq","Active"])
    for i in items: w.writerow([i.id,i.name,i.location,i.description,i.mu,i.sigma_sq,i.active])
    return Response(content=out.getvalue(), media_type="text/csv")

@router.get("/export/decisions.csv")
async def export_decisions(_: str = Depends(verify_admin), db: AsyncSession = Depends(get_db)):
    decisions = (await db.execute(select(Decision))).scalars().all()
    out = io.StringIO(); w = csv.writer(out)
    w.writerow(["AnnotatorID","WinnerID","LoserID","Time"])
    for d in decisions: w.writerow([d.annotator_id,d.winner_id,d.loser_id,d.time])
    return Response(content=out.getvalue(), media_type="text/csv")
