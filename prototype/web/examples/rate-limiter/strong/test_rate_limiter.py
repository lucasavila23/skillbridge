import unittest

from rate_limiter import RateLimiter


class FakeClock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


class RateLimiterTest(unittest.TestCase):
    def setUp(self):
        self.clock = FakeClock()
        self.rl = RateLimiter(limit=3, window_seconds=10, clock=self.clock)

    def test_allows_exactly_the_limit(self):
        self.assertEqual([self.rl.check("a").allowed for _ in range(4)], [True, True, True, False])

    def test_window_is_rolling(self):
        self.rl.check("a")            # t=0
        self.clock.now += 4
        self.rl.check("a")            # t=4
        self.rl.check("a")            # t=4
        self.clock.now += 6           # t=10: the first request has left the window
        self.assertTrue(self.rl.check("a").allowed)
        self.assertFalse(self.rl.check("a").allowed)

    def test_retry_after_is_accurate(self):
        for _ in range(3):
            self.rl.check("a")
        self.clock.now += 2.5
        self.assertEqual(self.rl.check("a").retry_after_ms, 7500)

    def test_refused_requests_use_no_quota(self):
        for _ in range(3):
            self.rl.check("a")
        for _ in range(50):
            self.rl.check("a")        # hammering while blocked
        self.clock.now += 10
        self.assertTrue(self.rl.check("a").allowed)

    def test_keys_are_independent(self):
        for _ in range(3):
            self.rl.check("a")
        self.assertTrue(self.rl.check("b").allowed)

    def test_sweep_forgets_idle_keys(self):
        self.rl.check("a")
        self.clock.now += 11
        self.rl.sweep()
        self.assertEqual(self.rl._hits, {})


if __name__ == "__main__":
    unittest.main()
