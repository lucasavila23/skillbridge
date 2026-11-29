import csv

for row in csv.reader(open("customers.csv")):
    if "" in row:
        print("missing value", row)
