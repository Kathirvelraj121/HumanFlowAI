from config import Settings


def test_default_humanizer_model_is_open_humanizer():
    assert Settings(_env_file=None).humanizer_model == "gohumanize/gohumanize-open-humanizer"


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
