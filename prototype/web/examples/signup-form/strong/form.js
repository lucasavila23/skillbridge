import { rules, validate } from "./validate.js";

const form = document.getElementById("signup");
const status = document.getElementById("status");
const fields = Object.keys(rules);

const valueOf = (name) => (form.elements[name].type === "checkbox" ? form.elements[name].checked : form.elements[name].value);

function show(name, message) {
  const input = form.elements[name];
  document.getElementById(`${name}-error`).textContent = message;
  input.setAttribute("aria-invalid", message ? "true" : "false");
}

// Validate a field when the user leaves it (or ticks the box).
for (const name of fields) {
  const input = form.elements[name];
  input.addEventListener(input.type === "checkbox" ? "change" : "blur", () => show(name, rules[name](valueOf(name))));
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const errors = validate(Object.fromEntries(fields.map((n) => [n, valueOf(n)])));
  fields.forEach((n) => show(n, errors[n] ?? ""));

  const firstInvalid = fields.find((n) => errors[n]);
  if (firstInvalid) {
    status.textContent = "";
    form.elements[firstInvalid].focus(); // values are kept: nothing is reset
    return;
  }
  status.textContent = "Account created. Check your email to confirm it.";
});
