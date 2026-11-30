# Sample submissions

Synthetic student submissions for trying the grader by hand on a local or preview deployment. They are not ground-truth labels (see `../ground-truth/`).

| Challenge | `strong/` (should pass) | `weak/` (should fail) |
|---|---|---|
| `order-totals` (in the folder itself) | ✓ | |
| `retention-sql` | `cat seed.sql retention.sql \| sqlite3 -header -column` | counts events, not users; wrong window; drops users with no events |
| `signup-form` | `node --test`; serve with `python3 -m http.server` | alerts instead of inline errors, no labels, misses password and terms rules |
| `rate-limiter` | `python3 -m unittest -v` | fixed window, refused requests use quota, memory grows forever |
| `nif-validator` | `node --test` | no NIE support, no normalising, returns only true/false |

To test one: open the challenge, sign in with the placeholder, and upload every file in the folder together.
