# Accessible sign-up form

## How to run

The page uses ES modules, so serve the folder instead of opening the file directly:

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node --test                   # runs the validation tests (Node 18+)
```

## Approach

The rules live in `validate.js` as plain functions with no DOM, so `validate.test.js` tests them in Node. `form.js` only wires them to the page: it checks a field when you leave it, checks everything on submit, writes each message into the `<p>` linked to its input with `aria-describedby`, and sets `aria-invalid`. On submit with errors it focuses the first invalid field; it never resets the form, so nothing you typed is lost. The success message goes into a `role="status"` live region so screen readers announce it.

I tested it with the keyboard only (Tab, Space for the checkbox, Enter to submit) and with VoiceOver on macOS.

## One decision

I set `novalidate` on the form and show my own messages instead of the browser's built-in bubbles. The built-in ones disappear after a few seconds, look different in every browser, and can't say "including a number". Keeping one source of rules in `validate.js` also means the same rules could run on the server later.
