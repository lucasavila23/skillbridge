import csv
import re
import sys
from datetime import datetime

REQUIRED = ["customer_id", "name", "email", "country", "signup_date"]
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def valid_date(value):
    try:
        datetime.strptime(value, "%Y-%m-%d")
        return True
    except ValueError:
        return False


def row_errors(row, first_seen):
    errors = [f"missing {f}" for f in REQUIRED if not row.get(f)]
    if row.get("email") and not EMAIL.match(row["email"]):
        errors.append(f"invalid email '{row['email']}'")
    if row.get("signup_date") and not valid_date(row["signup_date"]):
        errors.append(f"invalid signup_date '{row['signup_date']}'")
    cid = row.get("customer_id")
    if cid and cid in first_seen:
        errors.append(f"duplicate customer_id {cid} (first on line {first_seen[cid]})")
    return errors


def check(path):
    checked = invalid = 0
    first_seen = {}
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f, skipinitialspace=True)
        if reader.fieldnames is None:
            print("rows checked: 0, valid: 0, invalid: 0 (empty file)")
            return
        for raw in reader:
            row = {k.strip(): (v or "").strip() for k, v in raw.items() if k}
            if not any(row.values()):
                continue  # blank line, e.g. the trailing one
            checked += 1
            line = reader.line_num
            errors = row_errors(row, first_seen)
            if row.get("customer_id") and row["customer_id"] not in first_seen:
                first_seen[row["customer_id"]] = line
            if errors:
                invalid += 1
                print(f"line {line}: " + "; ".join(errors))
    print(f"rows checked: {checked}, valid: {checked - invalid}, invalid: {invalid}")


if __name__ == "__main__":
    check(sys.argv[1] if len(sys.argv) > 1 else "customers.csv")
