import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";

type Row = Record<string, string>;
const REQUIRED = ["customer_id", "name", "email", "country", "signup_date"];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function isValidDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = m.slice(1).map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

function checkRow(row: Row, seen: Map<string, number>): string[] {
  const reasons = REQUIRED.filter((f) => !row[f]).map((f) => `missing ${f}`);
  if (row.email && !EMAIL.test(row.email)) reasons.push(`invalid email "${row.email}"`);
  if (row.signup_date && !isValidDate(row.signup_date)) reasons.push(`invalid signup_date "${row.signup_date}"`);
  if (row.customer_id && seen.has(row.customer_id))
    reasons.push(`duplicate customer_id ${row.customer_id} (first on line ${seen.get(row.customer_id)})`);
  return reasons;
}

const text = readFileSync(process.argv[2] ?? "customers.csv", "utf8");
const records: { record: Row; info: { lines: number } }[] = text.trim()
  ? parse(text, { columns: true, trim: true, skip_empty_lines: true, info: true })
  : [];

const seen = new Map<string, number>();
let invalid = 0;
for (const { record, info } of records) {
  const reasons = checkRow(record, seen);
  if (record.customer_id && !seen.has(record.customer_id)) seen.set(record.customer_id, info.lines);
  if (reasons.length) {
    invalid++;
    console.log(`line ${info.lines}: ${reasons.join("; ")}`);
  }
}
console.log(`rows checked: ${records.length}, valid: ${records.length - invalid}, invalid: ${invalid}`);
process.exitCode = invalid ? 1 : 0;
