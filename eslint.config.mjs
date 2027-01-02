import nextConfig from "eslint-config-next";
import tseslint from "typescript-eslint";

// eslint-config-next >= 16 exporta flat config nativa: ya no pasa por
// FlatCompat (re-normalizar configs planas lanza TypeError circular).
// El bloque de reglas propio registra typescript-eslint en el mismo objeto.
const eslintConfig = [
  ...nextConfig,
  {
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules: {
      // Los parámetros con prefijo `_` son convención de "intencionalmente
      // sin uso" (firmas de mocks, handlers tipados); no reportarlos.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // Reglas nuevas de eslint-config-next 16 sobre código preexistente:
      // se degradan a warning para conservar el contrato de lint verde y
      // atender los hallazgos en un cambio propio (issue #222, Fase 2).
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/error-boundaries": "warn",
    },
  },
  {
    ignores: [
      // Next.js build output:
      ".next/**",
      "out/**",
      "next-env.d.ts",
      // Nitro/eve build output and vendored runtime snapshots (en cualquier
      // subdirectorio: agents/*/.output, agents/*/.eve, etc.):
      "**/.output/**",
      "**/.eve/**",
      // Tool caches and vendored files:
      "node_modules/**",
      ".vercel/**",
      "coverage/**",
      "*.tsbuildinfo",
    ],
  },
];

export default eslintConfig;
