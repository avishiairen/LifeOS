import pytest
from httpx import AsyncClient, ASGITransport
from main import app
from database import engine, Base

@pytest.fixture(autouse=True)
async def setup_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield

@pytest.mark.asyncio
async def test_health():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "Life OS Cloud Engine"

@pytest.mark.asyncio
async def test_sync_push_and_pull():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        push_payload = {
            "tasks": [
                {
                    "id": "test-task-1",
                    "category_id": "test-cat-1",
                    "title": "Backend Sync Verification Task",
                    "target_type": "boolean",
                    "target_value": 1.0,
                    "sort_order": 0,
                    "show_on_today": True,
                    "is_archived": False,
                    "created_at": "2026-09-19T10:00:00Z",
                    "updated_at": "2026-09-19T10:00:00Z",
                }
            ],
            "body_weight_logs": [
                {
                    "id": "test-weight-1",
                    "date": "2026-09-19",
                    "weight": 72.5,
                    "unit": "kg",
                    "created_at": "2026-09-19T10:00:00Z",
                }
            ],
        }
        res_push = await ac.post("/api/v1/sync/push", json=push_payload)
        assert res_push.status_code == 200
        push_data = res_push.json()
        assert push_data["status"] == "synchronized"

        res_pull = await ac.get("/api/v1/sync/pull")
        assert res_pull.status_code == 200
        pull_data = res_pull.json()
        assert any(t["id"] == "test-task-1" for t in pull_data["tasks"])

@pytest.mark.asyncio
async def test_ai_insights():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        ai_req = {"query": "How consistent was I this month?"}
        response = await ac.post("/api/v1/ai/insights", json=ai_req)
        assert response.status_code == 200
        data = response.json()
        assert "grounded_records" in data
        assert "insight" in data
        assert "Grounded Data Analysis" in data["insight"]
