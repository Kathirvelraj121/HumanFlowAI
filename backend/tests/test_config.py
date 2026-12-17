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


def test_nvidia_settings_are_configurable_from_backend_environment(monkeypatch):
    monkeypatch.setenv("NVIDIA_BASE_URL", "https://integrate.api.nvidia.com/v1")
    monkeypatch.setenv("NVIDIA_API_KEY", "nvapi-test-key")
    monkeypatch.setenv("NVIDIA_MODEL", "qwen/qwen4-35b-a3b")
    monkeypatch.setenv("NVIDIA_MAX_TOKENS", "2048")

    settings = Settings(_env_file=None)

    assert settings.nvidia_base_url == "https://integrate.api.nvidia.com/v1"
    assert settings.nvidia_api_key == "nvapi-test-key"
    assert settings.nvidia_model == "qwen/qwen4-35b-a3b"
    assert settings.nvidia_max_tokens == 2048


def test_nvidia_defaults_to_integrate_api_and_llama_3_3(monkeypatch):
    monkeypatch.delenv("NVIDIA_BASE_URL", raising=False)
    monkeypatch.delenv("NVIDIA_API_KEY", raising=False)
    monkeypatch.delenv("NVIDIA_MODEL", raising=False)

    settings = Settings(_env_file=None)

    assert settings.nvidia_base_url == "https://integrate.api.nvidia.com/v1"
    assert settings.nvidia_api_key is None
    assert settings.nvidia_model == "qwen/qwen4-35b-a3b"


def test_crossref_settings_use_public_api_by_default():
    settings = Settings(_env_file=None)

    assert settings.crossref_url == "https://api.crossref.org"
    assert settings.crossref_mailto is None
