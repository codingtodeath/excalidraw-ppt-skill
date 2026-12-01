import { build } from "esbuild";

await build({
  entryPoints: ["scene.js"],
  outfile: "runtime.js",
  bundle: true,
  minify: true,
  platform: "browser",
  format: "esm",
  define: { "process.env.NODE_ENV": '"production"' },
});
