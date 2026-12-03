import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["out/**", "build/**", "public/**", "env/wporg/**"]),
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [tseslint.configs.recommended, reactHooks.configs.flat.recommended],
  },
  // The block's editor script is plain JavaScript with JSX, as wordpress.org's blocks are.
  {
    files: ["src/block/*.js"],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  },
]);
