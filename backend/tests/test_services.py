import asyncio
from types import SimpleNamespace

import pytest
import requests

from services import gemini_service, huggingface_service as hf


# ── Hugging Face ──────────────────────────────────────────────────────────────
def test_short_text_is_one_chunk():
    assert hf._split_text(" hello world ") == ["hello world"]


@pytest.mark.parametrize("length", [3_001, 6_100, 50_000])
def test_split_keeps_every_word_in_even_chunks(length):
    text = ("word " * length)[:length].strip()
    chunks = hf._split_text(text)

    assert " ".join(chunks) == text
    assert max(map(len, chunks)) <= hf.BART_INPUT_LIMIT
    assert min(map(len, chunks)) > hf.BART_INPUT_LIMIT / 3


def test_split_text_without_spaces():
    chunks = hf._split_text("字" * 7_000)
    assert "".join(chunks) == "字" * 7_000
    assert max(map(len, chunks)) <= hf.BART_INPUT_LIMIT


def test_long_transcript_is_summarized_to_the_end(monkeypatch):
    calls = []

    def summarize_chunk(text):
        calls.append(text)
        return f"part {len(calls)}"

    monkeypatch.setattr(hf, "_summarize_chunk", summarize_chunk)
    result = hf._summarize("word " * 1_500 + "ending")

    assert any(call.endswith("ending") for call in calls)
    assert calls[-1] == " ".join(f"part {i}" for i in range(1, len(calls)))
    assert result == f"part {len(calls)}"


def test_summarize_stops_when_text_does_not_shrink(monkeypatch):
    monkeypatch.setattr(hf, "_summarize_chunk", lambda text: text + "!")
    assert hf._summarize("word " * 2_000)


def test_transcription_timeout(monkeypatch, tmp_path):
    def post(*args, **kwargs):
        raise requests.ReadTimeout

    audio = tmp_path / "a.mp3"
    audio.write_bytes(b"audio")
    monkeypatch.setattr(hf, "HF_API_TOKEN", "test")
    monkeypatch.setattr(hf.requests, "post", post)

    with pytest.raises(TimeoutError):
        hf._transcribe(str(audio))


# ── Gemini ────────────────────────────────────────────────────────────────────
@pytest.fixture
def gemini(monkeypatch):
    """Replace the Gemini SDK with a fake that records deleted files."""
    fake = SimpleNamespace(state="ACTIVE", error=None, deleted=[], polls=0)

    def get_file(name):
        fake.polls += 1
        return SimpleNamespace(state=SimpleNamespace(name=fake.state))

    def generate_content(prompt):
        if fake.error:
            raise fake.error
        return SimpleNamespace(text=" text ")

    monkeypatch.setattr(gemini_service, "GEMINI_API_KEY", "test")
    monkeypatch.setattr(
        gemini_service,
        "genai",
        SimpleNamespace(
            upload_file=lambda path, mime_type: SimpleNamespace(name="files/1"),
            get_file=get_file,
            delete_file=fake.deleted.append,
            GenerativeModel=lambda name: SimpleNamespace(
                generate_content=generate_content
            ),
        ),
    )
    return fake


def run_gemini():
    return asyncio.run(gemini_service.transcribe_and_summarize("a.mp3", "a.mp3"))


def test_gemini_success(gemini):
    assert run_gemini() == {"transcript": "text", "summary": "text"}
    assert gemini.deleted == ["files/1"]


def test_gemini_failed_file_stops_at_once(gemini):
    gemini.state = "FAILED"
    with pytest.raises(ValueError, match="could not process"):
        run_gemini()
    assert gemini.polls == 1
    assert gemini.deleted == ["files/1"]


def test_gemini_deletes_file_after_error(gemini):
    gemini.error = RuntimeError("quota")
    with pytest.raises(RuntimeError, match="quota"):
        run_gemini()
    assert gemini.deleted == ["files/1"]
