import sys
from datetime import datetime

path = sys.argv[1]
seen = set()
checked = 0
invalid = 0

with open(path) as f:
    lines = f.read().split("\n")

for n, line in enumerate(lines[1:], start=2):
    if line == "":
        continue
    cols = line.split(",")
    checked += 1
    reasons = []
    if len(cols) != 5:
        reasons.append("wrong number of columns")
    else:
        cid, name, email, country, date = cols
        for label, value in [("customer_id", cid), ("name", name), ("email", email), ("country", country), ("signup_date", date)]:
            if value == "":
                reasons.append("missing " + label)
        if email != "" and ("@" not in email or "." not in email.split("@")[-1]):
            reasons.append("invalid email")
        if date != "":
            try:
                datetime.strptime(date, "%Y-%m-%d")
            except ValueError:
                reasons.append("invalid date")
        if cid in seen:
            reasons.append("duplicate id")
        seen.add(cid)
    if reasons:
        invalid += 1
        print("line", n, ":", ", ".join(reasons))

print("checked", checked, "valid", checked - invalid, "invalid", invalid)
