import tempfile

import pytest
from fastapi.testclient import TestClient

from main import app
from routes import transcribe as route

client = TestClient(app)


@pytest.fixture(autouse=True)
def temp_dir(tmp_path, monkeypatch):
    """Keep temp files in one place so tests can check they are removed."""
    monkeypatch.setattr(tempfile, "tempdir", str(tmp_path))
    return tmp_path


def fake_provider(monkeypatch, name, error=None):
    seen = {}

    async def run(path, filename):
        with open(path, "rb") as f:
            seen["bytes"] = f.read()
        if error:
            raise error
        return {"transcript": "hello world", "summary": "a greeting"}

    monkeypatch.setattr(getattr(route, name), "transcribe_and_summarize", run)
    return seen


def post(name="a.mp3", content=b"audio", provider="gemini"):
    return client.post(
        "/api/transcribe",
        files={"file": (name, content)},
        data={"provider": provider},
    )


def test_health():
    assert client.get("/health").json()["status"] == "ok"


@pytest.mark.parametrize(
    "provider, service",
    [("gemini", "gemini_service"), ("huggingface", "huggingface_service")],
)
def test_success(monkeypatch, temp_dir, provider, service):
    seen = fake_provider(monkeypatch, service)
    content = b"x" * (2 * 1024 * 1024 + 5)  # spans several read chunks

    response = post(content=content, provider=provider)

    assert response.status_code == 200
    assert response.json()["transcript"] == "hello world"
    assert response.json()["provider_used"] == provider
    assert seen["bytes"] == content
    assert list(temp_dir.iterdir()) == []


def test_rejects_unsupported_extension():
    assert post(name="notes.txt").status_code == 400


def test_rejects_unknown_provider():
    assert post(provider="other").status_code == 400


def test_size_limit(monkeypatch, temp_dir):
    fake_provider(monkeypatch, "gemini_service")
    monkeypatch.setattr(route, "MAX_FILE_SIZE_MB", 1)

    assert post(content=b"x" * 1024 * 1024).status_code == 200
    assert post(content=b"x" * (1024 * 1024 + 1)).status_code == 413
    assert list(temp_dir.iterdir()) == []


@pytest.mark.parametrize(
    "error, status",
    [(ValueError("bad"), 400), (TimeoutError("slow"), 504), (RuntimeError("x"), 500)],
)
def test_provider_errors(monkeypatch, temp_dir, error, status):
    fake_provider(monkeypatch, "gemini_service", error)

    assert post().status_code == status
    assert list(temp_dir.iterdir()) == []
