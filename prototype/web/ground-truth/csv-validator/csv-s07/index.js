const fs = require("fs");

const data = fs.readFileSync("customers.csv", "utf8");
const rows = data.split("\n");
rows.forEach((r, i) => {
  console.log(i, r);
});
// TODO: validate
