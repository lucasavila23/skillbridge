import csv


class CSVValidator:
    """A robust and scalable CSV validator."""

    def __init__(self, file_path):
        self.file_path = file_path
        self.errors = []

    def validate(self):
        """Validate the CSV file."""
        with open(self.file_path) as f:
            reader = csv.DictReader(f)
            for row in reader:
                self.validate_row(row)
        return self.errors

    def validate_row(self, row):
        """Validate a single row."""
        for key, value in row.items():
            if value is None or value == "":
                self.errors.append(f"Missing value for {key}")
        if "@" not in (row.get("email") or ""):
            self.errors.append("Invalid email")


if __name__ == "__main__":
    validator = CSVValidator("customers.csv")
    print(validator.validate())
