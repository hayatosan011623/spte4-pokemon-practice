"""
Auth API テスト
@spec SPEC-API-001 AC-1, AC-4
"""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register(client: AsyncClient):
    res = await client.post("/api/auth/register", json={
        "username": "newuser",
        "password": "password123",
    })
    assert res.status_code == 201
    data = res.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_register_duplicate(client: AsyncClient):
    await client.post("/api/auth/register", json={
        "username": "dup_user",
        "password": "password123",
    })
    res = await client.post("/api/auth/register", json={
        "username": "dup_user",
        "password": "password456",
    })
    assert res.status_code == 409


@pytest.mark.asyncio
async def test_register_short_username(client: AsyncClient):
    res = await client.post("/api/auth/register", json={
        "username": "ab",
        "password": "password123",
    })
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_register_short_password(client: AsyncClient):
    res = await client.post("/api/auth/register", json={
        "username": "validuser",
        "password": "12345",
    })
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_login(client: AsyncClient):
    await client.post("/api/auth/register", json={
        "username": "loginuser",
        "password": "password123",
    })
    res = await client.post("/api/auth/login", json={
        "username": "loginuser",
        "password": "password123",
    })
    assert res.status_code == 200
    assert "access_token" in res.json()


@pytest.mark.asyncio
async def test_login_wrong_password(client: AsyncClient):
    await client.post("/api/auth/register", json={
        "username": "loginuser2",
        "password": "password123",
    })
    res = await client.post("/api/auth/login", json={
        "username": "loginuser2",
        "password": "wrong_password",
    })
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_login_unknown_user(client: AsyncClient):
    res = await client.post("/api/auth/login", json={
        "username": "nobody",
        "password": "password123",
    })
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_me(client: AsyncClient, auth_header: dict):
    res = await client.get("/api/auth/me", headers=auth_header)
    assert res.status_code == 200
    data = res.json()
    assert data["username"] == "testuser"
    assert "id" in data


@pytest.mark.asyncio
async def test_me_no_token(client: AsyncClient):
    res = await client.get("/api/auth/me")
    assert res.status_code in (401, 403)


@pytest.mark.asyncio
async def test_me_invalid_token(client: AsyncClient):
    res = await client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.token.here"})
    assert res.status_code == 401
