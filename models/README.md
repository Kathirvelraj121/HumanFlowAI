# Model cache

Hugging Face weights are downloaded here on first use (`MODELS_CACHE_DIR`, default `../models` relative to `backend/`).
The sub-folders mirror the loaders in `backend/ai_models/`:

| Folder | Model | Approx. size |
|---|---|---|
| `humanizer/` | gohumanize/gohumanize-open-humanizer (Qwen3-4B, Apache-2.0, English-only) | 8 GB (bf16) |
| `pegasus/` | tuner007/pegasus_paraphrase | 2.3 GB |
| `grammar/` | vennify/t5-base-grammar-correction | 0.9 GB |
| `roberta/` | openai-community/roberta-base-openai-detector | 0.5 GB |
| `bart/` | facebook/bart-large-cnn | 1.6 GB |
| `nllb/` | facebook/nllb-200-distilled-600M | 2.5 GB |

The Hugging Face cache layout (`models--org--name/…`) is managed by `transformers`; the folders above are
placeholders so you can pre-seed or mount weights per model. Nothing here is committed to git.

To pre-download everything before going offline (set `HF_TOKEN` only when a configured model is gated):

```bash
cd backend
MODEL_MODE=full HF_TOKEN=hf_xxx python -c "from ai_models import registry; registry.preload(); print(registry.status())"
```
