import csv
import re
import sys
from datetime import datetime

FIELDS = ["customer_id", "name", "email", "country", "signup_date"]

def check_row(row, ids):
    reasons = []
    for field in FIELDS:
        if not (row.get(field) or "").strip():
            reasons.append("missing " + field)
    email = (row.get("email") or "").strip()
    if email and not re.match(r"[^@]+@[^@]+\.[a-z]+$", email):
        reasons.append("invalid email")
    date = (row.get("signup_date") or "").strip()
    if date:
        try:
            datetime.strptime(date, "%Y-%m-%d")
        except ValueError:
            reasons.append("invalid date")
    cid = (row.get("customer_id") or "").strip()
    if cid in ids:
        reasons.append("duplicate customer_id")
    ids.add(cid)
    return reasons

def main():
    ids = set()
    total = bad = 0
    with open(sys.argv[1], newline="") as f:
        for i, row in enumerate(csv.DictReader(f), start=1):
            total += 1
            reasons = check_row(row, ids)
            if reasons:
                bad += 1
                print(f"row {i}: {', '.join(reasons)}")
    print(f"{total} checked, {total - bad} valid, {bad} invalid")

main()
