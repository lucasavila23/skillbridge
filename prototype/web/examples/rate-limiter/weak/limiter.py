import time

counts = {}

def check(key, limit=100):
    minute = int(time.time() / 60)
    k = key + str(minute)
    counts[k] = counts.get(k, 0) + 1
    return counts[k] <= limit
