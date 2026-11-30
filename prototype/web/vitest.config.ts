import { configDefaults, defineConfig } from "vitest/config";

// ground-truth/ holds sample student submissions; their own tests are not ours.
export default defineConfig({ test: { exclude: [...configDefaults.exclude, "ground-truth/**", "examples/**"] } });
