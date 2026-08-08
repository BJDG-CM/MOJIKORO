import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const serverDirectory = join(process.cwd(), "dist", "server");
await mkdir(serverDirectory, { recursive: true });
await writeFile(join(serverDirectory, "index.js"), `export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
`);
