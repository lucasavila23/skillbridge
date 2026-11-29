import csv
import re
import sys

REQUIRED = ["customer_id", "name", "email", "country", "signup_date"]
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def problems(row):
    found = [f"missing {f}" for f in REQUIRED if not row.get(f)]
    if row.get("email") and not EMAIL.match(row["email"]):
        found.append("invalid email")
    return found


def main(path):
    checked = bad = 0
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f, skipinitialspace=True)
        for raw in reader:
            row = {k.strip(): (v or "").strip() for k, v in raw.items() if k}
            if not any(row.values()):
                continue
            checked += 1
            p = problems(row)
            if p:
                bad += 1
                print(f"line {reader.line_num}: {', '.join(p)}")
    print(f"checked {checked}, valid {checked - bad}, invalid {bad}")


if __name__ == "__main__":
    main(sys.argv[1])
