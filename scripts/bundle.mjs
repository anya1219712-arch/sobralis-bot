// Собирает функцию в один файл — для вставки в редактор Supabase Dashboard без CLI.
import { build } from "esbuild";
await build({
  entryPoints: ["supabase/functions/sobralis/index.ts"],
  bundle: true, format: "esm", platform: "neutral", target: "es2022",
  external: ["npm:*"], outfile: "dist/sobralis.bundle.ts",
  banner: { js: "// Сгенерировано scripts/bundle.mjs из supabase/functions/sobralis/*.ts — не редактировать вручную." },
});
console.log("dist/sobralis.bundle.ts готов");
