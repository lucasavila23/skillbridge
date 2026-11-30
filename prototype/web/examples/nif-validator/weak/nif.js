export function validateId(id) {
  const letters = "TRWAGMYFPDXBNJZSQVHLCKE";
  if (id.length != 9) return false;
  const num = parseInt(id.slice(0, 8));
  return id[8] == letters[num % 23];
}
