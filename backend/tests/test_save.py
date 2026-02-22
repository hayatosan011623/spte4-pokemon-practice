"""
Save/Load API テスト
@spec SPEC-API-001 AC-2, AC-3
"""

import pytest
from httpx import AsyncClient

GAME_STATE = {
    "party": [],
    "mapId": 0,
    "playerX": 4,
    "playerY": 7,
    "brockDefeated": False,
}


@pytest.mark.asyncio
async def test_save_game(client: AsyncClient, auth_header: dict):
    res = await client.post("/api/save", json={
        "slot": 1,
        "game_state": GAME_STATE,
    }, headers=auth_header)
    assert res.status_code == 200
    data = res.json()
    assert data["message"] == "saved"
    assert data["slot"] == 1
    assert len(data["hash"]) == 64  # SHA-256


@pytest.mark.asyncio
async def test_save_and_load_roundtrip(client: AsyncClient, auth_header: dict):
    """AC-2: Save → Load → データ一致"""
    await client.post("/api/save", json={
        "slot": 1,
        "game_state": GAME_STATE,
    }, headers=auth_header)

    res = await client.get("/api/save/1", headers=auth_header)
    assert res.status_code == 200
    data = res.json()
    assert data["slot"] == 1
    assert data["game_state"]["mapId"] == 0
    assert data["game_state"]["playerX"] == 4
    assert data["game_state"]["playerY"] == 7
    assert data["game_state"]["brockDefeated"] is False


@pytest.mark.asyncio
async def test_load_not_found(client: AsyncClient, auth_header: dict):
    res = await client.get("/api/save/1", headers=auth_header)
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_save_overwrite(client: AsyncClient, auth_header: dict):
    """同じスロットへ上書き保存"""
    await client.post("/api/save", json={
        "slot": 1,
        "game_state": GAME_STATE,
    }, headers=auth_header)

    updated = {**GAME_STATE, "mapId": 12, "playerX": 5}
    await client.post("/api/save", json={
        "slot": 1,
        "game_state": updated,
    }, headers=auth_header)

    res = await client.get("/api/save/1", headers=auth_header)
    assert res.json()["game_state"]["mapId"] == 12


@pytest.mark.asyncio
async def test_save_multiple_slots(client: AsyncClient, auth_header: dict):
    for slot in [1, 2, 3]:
        await client.post("/api/save", json={
            "slot": slot,
            "game_state": {**GAME_STATE, "mapId": slot},
        }, headers=auth_header)

    res = await client.get("/api/save", headers=auth_header)
    assert res.status_code == 200
    saves = res.json()["saves"]
    assert len(saves) == 3


@pytest.mark.asyncio
async def test_save_invalid_slot(client: AsyncClient, auth_header: dict):
    res = await client.post("/api/save", json={
        "slot": 0,
        "game_state": GAME_STATE,
    }, headers=auth_header)
    assert res.status_code == 422

    res = await client.post("/api/save", json={
        "slot": 4,
        "game_state": GAME_STATE,
    }, headers=auth_header)
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_delete_save(client: AsyncClient, auth_header: dict):
    await client.post("/api/save", json={
        "slot": 1,
        "game_state": GAME_STATE,
    }, headers=auth_header)

    res = await client.delete("/api/save/1", headers=auth_header)
    assert res.status_code == 200
    assert res.json()["message"] == "deleted"

    res = await client.get("/api/save/1", headers=auth_header)
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_delete_not_found(client: AsyncClient, auth_header: dict):
    res = await client.delete("/api/save/1", headers=auth_header)
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_save_requires_auth(client: AsyncClient):
    res = await client.post("/api/save", json={
        "slot": 1,
        "game_state": GAME_STATE,
    })
    assert res.status_code in (401, 403)


@pytest.mark.asyncio
async def test_load_requires_auth(client: AsyncClient):
    res = await client.get("/api/save/1")
    assert res.status_code in (401, 403)


@pytest.mark.asyncio
async def test_brockDefeated_true_roundtrip(client: AsyncClient, auth_header: dict):
    state = {**GAME_STATE, "brockDefeated": True}
    await client.post("/api/save", json={
        "slot": 2,
        "game_state": state,
    }, headers=auth_header)

    res = await client.get("/api/save/2", headers=auth_header)
    assert res.json()["game_state"]["brockDefeated"] is True
