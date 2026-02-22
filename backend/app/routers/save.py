"""
Save Router — Save / Load / List / Delete
@spec SPEC-API-001 AC-2, AC-3
"""

import hashlib
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import SaveData
from app.schemas import SaveRequest, SaveResponse, LoadResponse, SaveListResponse, SaveListItem
from app.middleware.auth import get_current_user_id

router = APIRouter(prefix="/api/save", tags=["save"])


def _hash_state(game_state: dict) -> str:
    raw = json.dumps(game_state, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(raw.encode()).hexdigest()


@router.post("", response_model=SaveResponse, status_code=200)
async def save_game(
    req: SaveRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    data_hash = _hash_state(req.game_state)
    now = datetime.now(timezone.utc)

    # 既存スロットを検索
    result = await db.execute(
        select(SaveData).where(SaveData.user_id == user_id, SaveData.slot == req.slot)
    )
    save = result.scalar_one_or_none()

    if save:
        save.game_state = req.game_state
        save.data_hash = data_hash
        save.saved_at = now
    else:
        save = SaveData(
            user_id=user_id,
            slot=req.slot,
            game_state=req.game_state,
            data_hash=data_hash,
            saved_at=now,
        )
        db.add(save)

    await db.commit()
    await db.refresh(save)

    return SaveResponse(message="saved", slot=req.slot, hash=data_hash, saved_at=save.saved_at)


@router.get("/{slot}", response_model=LoadResponse)
async def load_game(
    slot: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SaveData).where(SaveData.user_id == user_id, SaveData.slot == slot)
    )
    save = result.scalar_one_or_none()
    if not save:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No save data found")

    # 整合性チェック
    expected_hash = _hash_state(save.game_state)
    if save.data_hash != expected_hash:
        raise HTTPException(status.HTTP_409_CONFLICT, "Save data integrity check failed")

    return LoadResponse(
        slot=save.slot,
        game_state=save.game_state,
        hash=save.data_hash,
        saved_at=save.saved_at,
    )


@router.get("", response_model=SaveListResponse)
async def list_saves(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SaveData).where(SaveData.user_id == user_id).order_by(SaveData.slot)
    )
    saves = result.scalars().all()
    return SaveListResponse(
        saves=[SaveListItem(slot=s.slot, hash=s.data_hash, saved_at=s.saved_at) for s in saves]
    )


@router.delete("/{slot}", status_code=200)
async def delete_save(
    slot: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SaveData).where(SaveData.user_id == user_id, SaveData.slot == slot)
    )
    save = result.scalar_one_or_none()
    if not save:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No save data found")

    await db.delete(save)
    await db.commit()
    return {"message": "deleted", "slot": slot}
