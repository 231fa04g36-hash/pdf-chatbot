import logging
import sys
from typing import Any

class SensitiveFilter(logging.Filter):
    """
    Filter to redact sensitive details like API keys or passwords.
    """
    def filter(self, record: logging.LogRecord) -> bool:
        # Prevent logging of sensitive strings in the log messages
        msg = str(record.msg)
        sensitive_keywords = ["password", "secret", "token", "api_key", "apikey", "bearer"]
        for key in sensitive_keywords:
            if key in msg.lower():
                # Simple redaction logic
                record.msg = f"[REDACTED LOG: Contains reference to sensitive keyword '{key}']"
                break
        return True

def setup_logging(log_level_name: str = "INFO") -> None:
    # Map string level to logging level
    level = getattr(logging, log_level_name.upper(), logging.INFO)

    # Root Logger setup
    root_logger = logging.getLogger()
    root_logger.setLevel(level)

    # Remove any existing handlers
    for handler in root_logger.handlers[:]:
        root_logger.removeHandler(handler)

    # Define standard format
    log_format = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)s:%(filename)s:%(lineno)d - %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )

    # Console handler using stdout (per requirement)
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(log_format)
    console_handler.addFilter(SensitiveFilter())

    root_logger.addHandler(console_handler)

    # Set library loggers to be less noisy
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("uvicorn.error").setLevel(logging.INFO)
    
    logging.info("Logging successfully initialized.")
