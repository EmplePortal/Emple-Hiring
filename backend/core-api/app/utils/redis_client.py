import json
import logging

import redis

from app.config import settings

logger = logging.getLogger(__name__)

try:
    redis_client = redis.from_url(settings.redis_url, socket_timeout=2)
    # Test connection
    redis_client.ping()
    REDIS_AVAILABLE = True
except Exception as e:
    logger.warning(f"Redis not available: {e}. Notifications will be disabled.")
    redis_client = None
    REDIS_AVAILABLE = False


def publish_notification(user_id: int, payload: dict) -> None:
    if not REDIS_AVAILABLE:
        logger.debug(f"Skipping notification for user {user_id} as Redis is unavailable.")
        return

    try:
        message = {"user_id": user_id, "data": payload}
        redis_client.publish("notifications", json.dumps(message))
    except Exception as e:
        logger.error(f"Failed to publish notification: {e}")

