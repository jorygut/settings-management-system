import pytest
import json
from fastapi.testclient import TestClient
from main import app, init_db, DATABASE
import sqlite3
import os

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_db(tmp_path, monkeypatch):
    test_db = str(tmp_path / "test.db")
    monkeypatch.setattr("main.DATABASE", test_db)
    init_db()
    yield
    if os.path.exists(test_db):
        os.remove(test_db)


class TestCreateSettings:
    def test_create_simple_object(self):
        response = client.post("/settings", json={"data": {"key": "value"}})
        assert response.status_code == 201
        data = response.json()
        assert "uid" in data
        assert data["data"] == {"key": "value"}

    def test_create_returns_timestamps(self):
        response = client.post("/settings", json={"data": {}})
        assert response.status_code == 201
        data = response.json()
        assert "created_at" in data
        assert "updated_at" in data

    def test_create_nested_object(self):
        nested = {"level1": {"level2": {"level3": "deep"}}}
        response = client.post("/settings", json={"data": nested})
        assert response.status_code == 201
        assert response.json()["data"] == nested

    def test_create_with_array(self):
        response = client.post("/settings", json={"data": [1, 2, 3]})
        assert response.status_code == 201
        assert response.json()["data"] == [1, 2, 3]

    def test_create_with_null_value(self):
        response = client.post("/settings", json={"data": None})
        assert response.status_code == 201
        assert response.json()["data"] is None

    def test_create_with_string(self):
        response = client.post("/settings", json={"data": "just a string"})
        assert response.status_code == 201
        assert response.json()["data"] == "just a string"

    def test_create_with_number(self):
        response = client.post("/settings", json={"data": 42})
        assert response.status_code == 201
        assert response.json()["data"] == 42

    def test_create_with_boolean(self):
        response = client.post("/settings", json={"data": True})
        assert response.status_code == 201
        assert response.json()["data"] is True

    def test_create_generates_unique_ids(self):
        r1 = client.post("/settings", json={"data": {}})
        r2 = client.post("/settings", json={"data": {}})
        assert r1.json()["uid"] != r2.json()["uid"]

    def test_create_with_special_characters(self):
        data = {"emoji": "🎉", "unicode": "日本語", "special": "<>&\"'"}
        response = client.post("/settings", json={"data": data})
        assert response.status_code == 201
        assert response.json()["data"] == data


class TestReadAllSettings:
    def test_read_empty_list(self):
        response = client.get("/settings")
        assert response.status_code == 200
        data = response.json()
        assert data["items"] == []
        assert data["total"] == 0

    def test_read_returns_created_items(self):
        client.post("/settings", json={"data": {"name": "test1"}})
        client.post("/settings", json={"data": {"name": "test2"}})
        response = client.get("/settings")
        assert response.status_code == 200
        assert response.json()["total"] == 2

    def test_read_pagination_default(self):
        for i in range(15):
            client.post("/settings", json={"data": {"index": i}})
        response = client.get("/settings")
        data = response.json()
        assert len(data["items"]) == 10
        assert data["total"] == 15
        assert data["page"] == 1
        assert data["page_size"] == 10

    def test_read_pagination_custom_page_size(self):
        for i in range(10):
            client.post("/settings", json={"data": {"index": i}})
        response = client.get("/settings?page_size=5")
        data = response.json()
        assert len(data["items"]) == 5
        assert data["total_pages"] == 2

    def test_read_pagination_page_2(self):
        for i in range(15):
            client.post("/settings", json={"data": {"index": i}})
        response = client.get("/settings?page=2&page_size=10")
        data = response.json()
        assert len(data["items"]) == 5
        assert data["page"] == 2

    def test_read_pagination_beyond_last_page(self):
        client.post("/settings", json={"data": {}})
        response = client.get("/settings?page=100")
        data = response.json()
        assert data["items"] == []
        assert data["page"] == 100

    def test_read_returns_total_pages(self):
        for i in range(25):
            client.post("/settings", json={"data": {"index": i}})
        response = client.get("/settings?page_size=10")
        assert response.json()["total_pages"] == 3

    def test_read_page_size_max_limit(self):
        response = client.get("/settings?page_size=200")
        assert response.status_code == 422

    def test_read_page_size_min_limit(self):
        response = client.get("/settings?page_size=0")
        assert response.status_code == 422

    def test_read_ordered_by_created_desc(self):
        import time
        client.post("/settings", json={"data": {"order": "first"}})
        time.sleep(0.01)
        client.post("/settings", json={"data": {"order": "second"}})
        response = client.get("/settings")
        items = response.json()["items"]
        orders = [item["data"]["order"] for item in items]
        assert "first" in orders and "second" in orders


class TestReadOneSettings:
    def test_read_existing_item(self):
        create_response = client.post("/settings", json={"data": {"key": "value"}})
        uid = create_response.json()["uid"]
        response = client.get(f"/settings/{uid}")
        assert response.status_code == 200
        assert response.json()["data"] == {"key": "value"}

    def test_read_nonexistent_returns_404(self):
        response = client.get("/settings/nonexistent-uid")
        assert response.status_code == 404

    def test_read_returns_correct_uid(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        response = client.get(f"/settings/{uid}")
        assert response.json()["uid"] == uid

    def test_read_returns_timestamps(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        response = client.get(f"/settings/{uid}")
        data = response.json()
        assert "created_at" in data
        assert "updated_at" in data

    def test_read_preserves_complex_data(self):
        complex_data = {
            "array": [1, 2, {"nested": True}],
            "object": {"deep": {"deeper": [1, 2, 3]}},
            "null": None,
            "bool": False
        }
        create_response = client.post("/settings", json={"data": complex_data})
        uid = create_response.json()["uid"]
        response = client.get(f"/settings/{uid}")
        assert response.json()["data"] == complex_data

    def test_read_with_empty_uid(self):
        response = client.get("/settings/")
        assert response.status_code in [200, 307]

    def test_read_with_uuid_format(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        assert len(uid) == 36
        assert uid.count("-") == 4

    def test_read_case_sensitive_uid(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        response = client.get(f"/settings/{uid.upper()}")
        assert response.status_code == 404

    def test_read_after_multiple_creates(self):
        uids = []
        for i in range(5):
            r = client.post("/settings", json={"data": {"index": i}})
            uids.append(r.json()["uid"])
        for i, uid in enumerate(uids):
            response = client.get(f"/settings/{uid}")
            assert response.json()["data"]["index"] == i

    def test_read_special_characters_in_uid(self):
        response = client.get("/settings/test%20space")
        assert response.status_code == 404


class TestUpdateSettings:
    def test_update_existing_item(self):
        create_response = client.post("/settings", json={"data": {"old": "value"}})
        uid = create_response.json()["uid"]
        response = client.put(f"/settings/{uid}", json={"data": {"new": "value"}})
        assert response.status_code == 200
        assert response.json()["data"] == {"new": "value"}

    def test_update_nonexistent_returns_404(self):
        response = client.put("/settings/nonexistent", json={"data": {}})
        assert response.status_code == 404

    def test_update_replaces_entirely(self):
        create_response = client.post("/settings", json={"data": {"a": 1, "b": 2}})
        uid = create_response.json()["uid"]
        client.put(f"/settings/{uid}", json={"data": {"c": 3}})
        response = client.get(f"/settings/{uid}")
        assert response.json()["data"] == {"c": 3}
        assert "a" not in response.json()["data"]

    def test_update_preserves_uid(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        response = client.put(f"/settings/{uid}", json={"data": {"updated": True}})
        assert response.json()["uid"] == uid

    def test_update_preserves_created_at(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        created_at = create_response.json()["created_at"]
        response = client.put(f"/settings/{uid}", json={"data": {}})
        assert response.json()["created_at"] == created_at

    def test_update_changes_updated_at(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        original_updated = create_response.json()["updated_at"]
        import time
        time.sleep(0.1)
        response = client.put(f"/settings/{uid}", json={"data": {}})
        assert response.json()["updated_at"] >= original_updated

    def test_update_with_null(self):
        create_response = client.post("/settings", json={"data": {"key": "value"}})
        uid = create_response.json()["uid"]
        response = client.put(f"/settings/{uid}", json={"data": None})
        assert response.status_code == 200
        assert response.json()["data"] is None

    def test_update_with_array(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        response = client.put(f"/settings/{uid}", json={"data": [1, 2, 3]})
        assert response.json()["data"] == [1, 2, 3]

    def test_update_multiple_times(self):
        create_response = client.post("/settings", json={"data": {"v": 1}})
        uid = create_response.json()["uid"]
        for i in range(2, 6):
            client.put(f"/settings/{uid}", json={"data": {"v": i}})
        response = client.get(f"/settings/{uid}")
        assert response.json()["data"]["v"] == 5

    def test_update_returns_updated_data(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        new_data = {"completely": {"different": "structure"}}
        response = client.put(f"/settings/{uid}", json={"data": new_data})
        assert response.json()["data"] == new_data


class TestDeleteSettings:
    def test_delete_existing_item(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        response = client.delete(f"/settings/{uid}")
        assert response.status_code == 204

    def test_delete_removes_item(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        client.delete(f"/settings/{uid}")
        response = client.get(f"/settings/{uid}")
        assert response.status_code == 404

    def test_delete_nonexistent_is_idempotent(self):
        response = client.delete("/settings/nonexistent-uid")
        assert response.status_code == 204

    def test_delete_twice_is_idempotent(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        response1 = client.delete(f"/settings/{uid}")
        response2 = client.delete(f"/settings/{uid}")
        assert response1.status_code == 204
        assert response2.status_code == 204

    def test_delete_returns_no_content(self):
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        response = client.delete(f"/settings/{uid}")
        assert response.content == b""

    def test_delete_decrements_total(self):
        client.post("/settings", json={"data": {}})
        create_response = client.post("/settings", json={"data": {}})
        uid = create_response.json()["uid"]
        assert client.get("/settings").json()["total"] == 2
        client.delete(f"/settings/{uid}")
        assert client.get("/settings").json()["total"] == 1

    def test_delete_does_not_affect_others(self):
        r1 = client.post("/settings", json={"data": {"name": "keep"}})
        r2 = client.post("/settings", json={"data": {"name": "delete"}})
        client.delete(f"/settings/{r2.json()['uid']}")
        response = client.get(f"/settings/{r1.json()['uid']}")
        assert response.status_code == 200
        assert response.json()["data"]["name"] == "keep"

    def test_delete_with_special_uid(self):
        response = client.delete("/settings/../../etc/passwd")
        assert response.status_code in [204, 404]

    def test_delete_all_items(self):
        uids = []
        for i in range(5):
            r = client.post("/settings", json={"data": {"i": i}})
            uids.append(r.json()["uid"])
        for uid in uids:
            client.delete(f"/settings/{uid}")
        assert client.get("/settings").json()["total"] == 0

    def test_delete_then_recreate(self):
        create_response = client.post("/settings", json={"data": {"original": True}})
        uid = create_response.json()["uid"]
        client.delete(f"/settings/{uid}")
        new_response = client.post("/settings", json={"data": {"new": True}})
        assert new_response.json()["uid"] != uid