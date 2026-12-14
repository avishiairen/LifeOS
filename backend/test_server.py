import sys
import asyncio

# Ensure UTF-8 output on Windows
sys.stdout.reconfigure(encoding='utf-8')

from httpx import AsyncClient, ASGITransport
from main import app
from database import engine, Base

async def run_all_tests():
    print("--- STARTING BACKEND AUTOMATED TESTS ---")

    # 1. Initialize Tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("[PASS] 1. Database schema created successfully.")

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # 2. Health check
        res = await ac.get("/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "ok"
        print("[PASS] 2. Health check endpoint verified: status=ok")

        # 3. Sync Push
        push_payload = {
            "tasks": [
                {
                    "id": "task-sync-verified-1",
                    "category_id": "cat-sync-1",
                    "title": "Backend Sync Test Task",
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
                    "id": "weight-sync-1",
                    "date": "2026-09-19",
                    "weight": 73.2,
                    "unit": "kg",
                    "created_at": "2026-09-19T10:00:00Z",
                }
            ],
        }
        res_push = await ac.post("/api/v1/sync/push", json=push_payload)
        assert res_push.status_code == 200
        push_json = res_push.json()
        assert push_json["status"] == "synchronized"
        print("[PASS] 3. Sync push endpoint verified: batch payload upserted.")

        # 4. Sync Pull
        res_pull = await ac.get("/api/v1/sync/pull")
        assert res_pull.status_code == 200
        pull_json = res_pull.json()
        assert any(t["id"] == "task-sync-verified-1" for t in pull_json["tasks"])
        assert any(w["id"] == "weight-sync-1" for w in pull_json["body_weight_logs"] for w in [t])
        print("[PASS] 4. Sync pull endpoint verified: remote state retrieved accurately.")

        # 5. Future AI Assistant Insights (Grounded in stored data)
        res_ai = await ac.post("/api/v1/ai/insights", json={"query": "How consistent am I?"})
        assert res_ai.status_code == 200
        ai_json = res_ai.json()
        assert "grounded_records" in ai_json
        assert ai_json["grounded_records"]["total_tasks"] >= 1
        assert "insight" in ai_json
        print("[PASS] 5. Grounded AI insights endpoint verified.")

    print("ALL BACKEND TESTS COMPLETED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_all_tests())
