// v210 — controllo automatico a ogni pubblicazione (idea dall'elenco awesome-code-review-tools: ESLint).
// Solo regole che trovano ERRORI VERI (codice che si rompe o non fa quello che sembra), niente regole di stile.
// (tolte no-sparse-arrays e no-func-assign: nell'app «[, f]» e lo scambio temporaneo di oppPer sono voluti)
import globals from "globals";
const regole = {
  "no-dupe-keys": "error", "no-duplicate-case": "error", "no-dupe-args": "error", "no-dupe-else-if": "error",
  "no-unreachable": "error", "no-unsafe-finally": "error", "no-self-assign": "error", "no-const-assign": "error",
  "no-class-assign": "error", "valid-typeof": "error", "no-unsafe-negation": "error",
  "no-compare-neg-zero": "error", "use-isnan": "error", "no-obj-calls": "error", "no-import-assign": "error",
  "no-redeclare": "error", "no-cond-assign": ["error", "except-parens"],
};
export default [
  { files: ["docs/**/*.js"], ignores: ["docs/vendor/**"], languageOptions: { ecmaVersion: "latest", sourceType: "script", globals: { ...globals.browser } }, rules: regole },
  { files: ["replica/ponte-cloudflare.js"], languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: { ...globals.serviceworker } }, rules: regole },
];
