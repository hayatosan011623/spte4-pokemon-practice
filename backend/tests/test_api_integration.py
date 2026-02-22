"""
API 統合テスト — Register → Login → Save → Load → Delete のフルフロー
@spec SPEC-API-001
"""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health(client: AsyncClient):
    res = await client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_full_flow(client: AsyncClient):
    """Register → Login → Save → Load → List → Delete → Verify"""

    # 1. Register
    res = await client.post("/api/auth/register", json={
        "username": "integration_user",
        "password": "securepass123",
    })
    assert res.status_code == 201
    token1 = res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token1}"}

    # 2. Login
    res = await client.post("/api/auth/login", json={
        "username": "integration_user",
        "password": "securepass123",
    })
    assert res.status_code == 200
    token2 = res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token2}"}

    # 3. Me
    res = await client.get("/api/auth/me", headers=headers)
    assert res.status_code == 200
    assert res.json()["username"] == "integration_user"

    # 4. Save (slot 1)
    game_state = {
        "party": [{"speciesId": 7, "level": 10, "nameJa": "ゼニガメ"}],
        "mapId": 0,
        "playerX": 4,
        "playerY": 7,
        "brockDefeated": False,
    }
    res = await client.post("/api/save", json={
        "slot": 1,
        "game_state": game_state,
    }, headers=headers)
    assert res.status_code == 200
    save_hash = res.json()["hash"]
    assert len(save_hash) == 64

    # 5. Load (slot 1)
    res = await client.get("/api/save/1", headers=headers)
    assert res.status_code == 200
    loaded = res.json()
    assert loaded["game_state"]["party"][0]["nameJa"] == "ゼニガメ"
    assert loaded["hash"] == save_hash

    # 6. Save (slot 2) — 進行後
    game_state_2 = {
        **game_state,
        "mapId": 2,
        "brockDefeated": True,
    }
    await client.post("/api/save", json={
        "slot": 2,
        "game_state": game_state_2,
    }, headers=headers)

    # 7. List all saves
    res = await client.get("/api/save", headers=headers)
    assert res.status_code == 200
    saves = res.json()["saves"]
    assert len(saves) == 2
    assert saves[0]["slot"] == 1
    assert saves[1]["slot"] == 2

    # 8. Delete slot 1
    res = await client.delete("/api/save/1", headers=headers)
    assert res.status_code == 200

    # 9. Verify slot 1 is gone
    res = await client.get("/api/save/1", headers=headers)
    assert res.status_code == 404

    # 10. Slot 2 still exists
    res = await client.get("/api/save/2", headers=headers)
    assert res.status_code == 200
    assert res.json()["game_state"]["brockDefeated"] is True


@pytest.mark.asyncio
async def test_user_isolation(client: AsyncClient):
    """異なるユーザーのセーブデータは分離される"""

    # User A
    res = await client.post("/api/auth/register", json={
        "username": "user_a",
        "password": "passA123",
    })
    headers_a = {"Authorization": f"Bearer {res.json()['access_token']}"}

    # User B
    res = await client.post("/api/auth/register", json={
        "username": "user_b",
        "password": "passB123",
    })
    headers_b = {"Authorization": f"Bearer {res.json()['access_token']}"}

    # User A saves
    await client.post("/api/save", json={
        "slot": 1,
        "game_state": {"mapId": 0, "owner": "A"},
    }, headers=headers_a)

    # User B saves to same slot
    await client.post("/api/save", json={
        "slot": 1,
        "game_state": {"mapId": 99, "owner": "B"},
    }, headers=headers_b)

    # User A loads — sees own data
    res = await client.get("/api/save/1", headers=headers_a)
    assert res.json()["game_state"]["owner"] == "A"

    # User B loads — sees own data
    res = await client.get("/api/save/1", headers=headers_b)
    assert res.json()["game_state"]["owner"] == "B"
