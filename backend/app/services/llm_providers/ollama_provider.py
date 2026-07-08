import json
import logging
import httpx
from typing import Generator, Dict, Any
from app.core.config import settings

logger = logging.getLogger("app.services.llm_provider.ollama")

class OllamaProvider:
    """
    Concrete implementation of LLMProvider targeting local Ollama models.
    """
    def generate_stream(
        self,
        prompt: str,
        system_prompt: str,
        temperature: float,
        max_tokens: int
    ) -> Generator[Dict[str, Any], None, None]:
        url = f"{settings.OLLAMA_API_URL}/api/chat"
        payload = {
            "model": settings.OLLAMA_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            "stream": True,
            "options": {
                "temperature": temperature,
                "num_predict": max_tokens
            }
        }

        logger.info(
            f"Initiating local streaming chat completion with Ollama API '{url}' "
            f"using model '{settings.OLLAMA_MODEL}'..."
        )

        try:
            with httpx.stream(
                "POST",
                url,
                json=payload,
                timeout=30.0
            ) as r:
                r.raise_for_status()
                prompt_tokens = 0
                completion_tokens = 0

                for line in r.iter_lines():
                    if not line:
                        continue

                    try:
                        data = json.loads(line)
                        if "message" in data and "content" in data["message"]:
                            yield {"type": "token", "token": data["message"]["content"]}

                        if data.get("done", False):
                            prompt_tokens = data.get("prompt_eval_count", 0)
                            completion_tokens = data.get("eval_count", 0)
                    except Exception as json_err:
                        logger.warning(f"Error parsing Ollama line JSON: {json_err}")

                # Yield usage statistics (Ollama local inference has zero USD cost)
                yield {
                    "type": "usage",
                    "input_tokens": prompt_tokens,
                    "output_tokens": completion_tokens,
                    "cost": 0.0
                }

        except Exception as e:
            logger.error(f"Ollama Provider streaming failure: {e}")
            raise e
