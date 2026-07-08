import hashlib
import json
import os
import logging
from typing import List
from app.core.config import settings
from app.core.exceptions import ExternalServiceException

logger = logging.getLogger("app.services.embedding")

# Lazy import statement wrappers to handle local environments without full ML package imports on startup
try:
    from openai import OpenAI
    from sentence_transformers import SentenceTransformer
    HAS_ML_DEPENDENCIES = True
except ImportError:
    HAS_ML_DEPENDENCIES = False

class DevEmbeddingCache:
    """
    Local JSON file cache used during development only to save API token costs and speed up iterations.
    Disabled in production.
    """
    def __init__(self):
        # Cache file resides in the backend workspace scratch directory
        self.cache_file = os.path.join(
            os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 
            "scratch", 
            "embedding_cache.json"
        )
        self.cache = {}
        if settings.ENVIRONMENT == "development":
            try:
                os.makedirs(os.path.dirname(self.cache_file), exist_ok=True)
                if os.path.exists(self.cache_file):
                    with open(self.cache_file, "r", encoding="utf-8") as f:
                        self.cache = json.load(f)
            except Exception as e:
                logger.warning(f"Could not load development embedding cache file: {e}")

    def get(self, text: str, model_name: str) -> List[float] | None:
        if settings.ENVIRONMENT != "development":
            return None
        key = self._make_key(text, model_name)
        return self.cache.get(key)

    def set(self, text: str, model_name: str, embedding: List[float]) -> None:
        if settings.ENVIRONMENT != "development":
            return
        key = self._make_key(text, model_name)
        self.cache[key] = embedding
        try:
            with open(self.cache_file, "w", encoding="utf-8") as f:
                json.dump(self.cache, f, ensure_ascii=False)
        except Exception as e:
            logger.warning(f"Could not save development embedding cache file: {e}")

    def _make_key(self, text: str, model_name: str) -> str:
        raw_val = f"{model_name}:{text}"
        return hashlib.md5(raw_val.encode("utf-8")).hexdigest()


class EmbeddingService:
    """
    Generates text chunk embeddings using OpenAI API or sentence-transformers fallback.
    """
    def __init__(self):
        self._local_model = None
        self._cache = DevEmbeddingCache()

    def get_embedding_model_info(self) -> str:
        """
        Retrieves the name of the active model that will be used based on settings provider and key availability.
        """
        if settings.EMBEDDING_PROVIDER == "openai" and settings.OPENAI_API_KEY:
            return settings.OPENAI_EMBEDDING_MODEL
        else:
            return settings.EMBEDDING_MODEL_NAME

    def _get_local_model(self):
        try:
            from sentence_transformers import SentenceTransformer
        except ImportError:
            raise RuntimeError("sentence-transformers library is not installed in the virtual environment.")

        if self._local_model is None:
            logger.info(f"Loading local sentence-transformers model: '{settings.EMBEDDING_MODEL_NAME}'")
            self._local_model = SentenceTransformer(settings.EMBEDDING_MODEL_NAME)
        return self._local_model

    def generate_embeddings(self, texts: List[str]) -> List[List[float]]:
        if not texts:
            return []

        # Determine target model depending on provider configuration
        model_name = self.get_embedding_model_info()
        logger.info(f"Generating embeddings for {len(texts)} chunks using: '{model_name}'")

        embeddings = [None] * len(texts)
        missing_indices = []
        missing_texts = []

        # 1. Resolve from local dev cache
        for i, text in enumerate(texts):
            cached = self._cache.get(text, model_name)
            if cached is not None:
                embeddings[i] = cached
            else:
                missing_indices.append(i)
                missing_texts.append(text)

        if not missing_texts:
            return embeddings

        # 2. Call embedding provider for uncached texts
        generated_embeddings = []
        if model_name == settings.OPENAI_EMBEDDING_MODEL:
            try:
                try:
                    from openai import OpenAI
                except ImportError:
                    raise RuntimeError("openai SDK is not installed in the virtual environment.")

                # Instantiate client with a strict 10 second timeout constraint
                client = OpenAI(api_key=settings.OPENAI_API_KEY, timeout=10.0)
                logger.info(f"Requesting OpenAI Embeddings from model '{model_name}' with 10s timeout...")
                response = client.embeddings.create(
                    input=missing_texts,
                    model=model_name
                )
                generated_embeddings = [data.embedding for data in response.data]
            except Exception as openai_err:
                logger.warning(
                    f"OpenAI embedding generation failed/timed out: {openai_err}. "
                    f"Falling back to local sentence-transformers model '{settings.EMBEDDING_MODEL_NAME}'."
                )
                # Fallback to local sentence-transformers model
                model_name = settings.EMBEDDING_MODEL_NAME
                local_model = self._get_local_model()
                encoded_np = local_model.encode(missing_texts)
                generated_embeddings = [vector.tolist() for vector in encoded_np]
        else:
            try:
                local_model = self._get_local_model()
                encoded_np = local_model.encode(missing_texts)
                generated_embeddings = [vector.tolist() for vector in encoded_np]
            except Exception as local_err:
                raise ExternalServiceException(
                    f"Failed to generate local sentence-transformers embeddings: {str(local_err)}"
                )

        # 3. Populate missing slices and update cache
        for idx, text, emb in zip(missing_indices, missing_texts, generated_embeddings):
            embeddings[idx] = emb
            self._cache.set(text, model_name, emb)

        return embeddings

# Instantiate singleton embedding service instance
embedding_service = EmbeddingService()
