f = open("customers.csv")
lines = f.readlines()
for i in range(1, len(lines)):
    parts = lines[i].split(",")
    if len(parts) < 5:
        print("bad row", i)
print("done")
