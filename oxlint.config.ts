import { defineConfig } from "oxlint";

export default defineConfig({
  plugins: ["import", "node", "eslint", "typescript", "oxc", "promise"],
  jsPlugins: ["@pulumi/eslint-plugin"],
  rules: {
    "no-unused-vars": "off",
  },
});
