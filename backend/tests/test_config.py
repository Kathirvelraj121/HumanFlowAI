from config import Settings


def test_cors_origins_accept_comma_separated_environment_value(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:5173, http://127.0.0.1:5173")

    settings = Settings(_env_file=None)

    assert settings.cors_origins == ["http://localhost:5173", "http://127.0.0.1:5173"]


def test_cors_origins_accept_json_environment_value(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", '["https://example.com"]')

    settings = Settings(_env_file=None)

    assert settings.cors_origins == ["https://example.com"]


def test_empty_cors_origins_environment_value_is_allowed(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "")

    settings = Settings(_env_file=None)

    assert settings.cors_origins == []


def test_ollama_settings_are_configurable_from_backend_environment(monkeypatch):
    monkeypatch.setenv("OLLAMA_BASE_URL", "http://localhost:11434")
    monkeypatch.setenv("OLLAMA_MODEL", "llama3:8b-instruct-q4_K_M")

    settings = Settings(_env_file=None)

    assert settings.ollama_base_url == "http://localhost:11434"
    assert settings.ollama_model == "llama3:8b-instruct-q4_K_M"


def test_ollama_defaults_to_llama3_2_latest(monkeypatch):
    monkeypatch.delenv("OLLAMA_MODEL", raising=False)

    settings = Settings(_env_file=None)

    assert settings.ollama_model == "llama3.2:latest"


def test_crossref_settings_use_public_api_by_default():
    settings = Settings(_env_file=None)

    assert settings.crossref_url == "https://api.crossref.org"
    assert settings.crossref_mailto is None
