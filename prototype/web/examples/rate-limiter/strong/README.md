# Per-key rate limiter

## How to run

Python 3.9+, standard library only:

```bash
python3 -m unittest -v
```

```python
limiter = RateLimiter(limit=100, window_seconds=60)
decision = limiter.check(api_key)
if not decision.allowed:
    return 429, {"Retry-After-Ms": decision.retry_after_ms}
```

## Approach

Each key keeps a queue of the timestamps of its allowed requests. On every check I drop timestamps older than the window, then allow the request if fewer than `limit` remain. If it is refused, the retry time is when the oldest timestamp leaves the window. Refused requests are not recorded, so a client that keeps retrying is not punished further. The clock is passed in, so the tests move time forward instead of sleeping.

## One decision

I chose a sliding log of timestamps over a fixed window counter. A fixed window lets a client send 2N requests in a moment around the boundary (N at 00:59 and N at 01:00), which is the burst this limiter exists to prevent. The cost is memory of up to N timestamps per active key; `sweep()` removes idle keys, and calling it every minute or so keeps memory bounded. For our limits (hundreds per minute) that is small.

## With several servers

The queues live in one process, so with several servers each one would allow N, and the real limit would be N times the number of servers. The usual fix is to keep the window in Redis, for example a sorted set per key, trimmed and counted in one atomic step.
