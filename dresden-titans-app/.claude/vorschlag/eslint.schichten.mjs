// Schichten-Regeln für den Ordnerumbau. In eslint.config.mjs an das defineConfig-Array anhängen:
//   import schichten from "./.claude/vorschlag/eslint.schichten.mjs";  ...  ...schichten,
// (oder die drei Objekte direkt hineinkopieren).
// Richtung: app -> features -> shared / components/ui. Nie umgekehrt.
export default [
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
];
