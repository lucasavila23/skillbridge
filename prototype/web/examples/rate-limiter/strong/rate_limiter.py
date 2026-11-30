"""Sliding-window rate limiter, one window per API key."""
from collections import deque
from dataclasses import dataclass
import time
from typing import Callable, Deque, Dict


@dataclass(frozen=True)
class Decision:
    allowed: bool
    retry_after_ms: int = 0


class RateLimiter:
    def __init__(self, limit: int, window_seconds: float, clock: Callable[[], float] = time.monotonic):
        if limit < 1 or window_seconds <= 0:
            raise ValueError("limit must be >= 1 and window_seconds > 0")
        self.limit = limit
        self.window = window_seconds
        self.clock = clock
        self._hits: Dict[str, Deque[float]] = {}

    def check(self, api_key: str) -> Decision:
        now = self.clock()
        hits = self._hits.setdefault(api_key, deque())
        # Drop requests that have left the rolling window.
        while hits and hits[0] <= now - self.window:
            hits.popleft()

        if len(hits) < self.limit:
            hits.append(now)  # only allowed requests use quota
            return Decision(True)

        retry = hits[0] + self.window - now
        return Decision(False, max(1, int(retry * 1000 + 0.999)))  # round up to whole ms

    def sweep(self) -> None:
        """Forget keys with no requests left in the window, so memory stays bounded."""
        cutoff = self.clock() - self.window
        for key in [k for k, h in self._hits.items() if not h or h[-1] <= cutoff]:
            del self._hits[key]
