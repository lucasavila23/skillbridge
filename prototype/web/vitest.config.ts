import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

// ground-truth/ holds sample student submissions; their own tests are not ours.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { exclude: [...configDefaults.exclude, "ground-truth/**", "examples/**"] },
});
