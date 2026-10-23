import os
import sys
import tempfile
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
_tmp = tempfile.mkdtemp(prefix="humanwrite-test-")
os.environ.update(
    DATABASE_URL=f"sqlite:///{_tmp}/test.db",
    MODEL_MODE="lite",
    LANGUAGETOOL_MODE="off",
    UPLOADS_DIR=f"{_tmp}/uploads",
    EXPORTS_DIR=f"{_tmp}/exports",
    LOGS_DIR=f"{_tmp}/logs",
    MODELS_CACHE_DIR=f"{_tmp}/models",
)


@pytest.fixture(scope="session")
def client():
    from fastapi.testclient import TestClient

    from main import app

    with TestClient(app) as c:
        yield c
