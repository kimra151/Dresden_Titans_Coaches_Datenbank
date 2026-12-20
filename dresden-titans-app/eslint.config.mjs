import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Schichten: app -> features -> shared / components/ui. Nie umgekehrt.
  {
    files: ["shared/**/*.{ts,tsx}", "components/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [
        { group: ["@/features/*", "@/features/**"], message: "shared/ und components/ui/ sind Basis-Code und dürfen keine Features importieren." },
        { group: ["@/app/*", "@/app/**"], message: "Basis-Code darf nicht aus app/ importieren." },
      ] }],
    },
  },
  {
    files: ["features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [
        { group: ["@/app/*", "@/app/**"], message: "Features dürfen nicht aus app/ (Routen) importieren. Gemeinsames gehört nach features/ oder shared/." },
      ] }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".claude/**",
  ]),
]);

export default eslintConfig;
