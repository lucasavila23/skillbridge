// Pure validation rules: no DOM, so they can be tested in Node.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const rules = {
  name: (v) => (v.trim() ? "" : "Enter your full name."),
  email: (v) => (EMAIL.test(v.trim()) ? "" : "Enter an email like name@example.com."),
  password: (v) => (v.length >= 8 && /\d/.test(v) ? "" : "Use at least 8 characters, including a number."),
  terms: (v) => (v ? "" : "Accept the terms to create your account."),
};

/** @returns {Record<string, string>} field -> error message, only for invalid fields */
export function validate(values) {
  const errors = {};
  for (const [field, rule] of Object.entries(rules)) {
    const message = rule(values[field] ?? "");
    if (message) errors[field] = message;
  }
  return errors;
}
