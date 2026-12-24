import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// One self-contained HTML file: it can run from a USB stick at a booth with no internet.
export default defineConfig({ base: "./", plugins: [viteSingleFile()] });
