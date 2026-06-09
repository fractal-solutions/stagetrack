import { serve } from "bun";
import index from "./index.html";
import { closeStore, ensureStore, resetStore, writeStore } from "./server/store-db";

ensureStore();

type StagetrackServer = ReturnType<typeof serve>;
const globalState = globalThis as typeof globalThis & { __stagetrackServer?: StagetrackServer };

function isPortInUse(error: unknown) {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      ((error as { code?: string }).code === "EADDRINUSE" || String((error as { code?: string }).code).includes("EADDRINUSE")),
  );
}

function createServer(port: number) {
  return serve({
    port,
    routes: {
      "/*": index,

      "/api/store": {
        async GET() {
          return Response.json(ensureStore());
        },

        async PUT(req) {
          const payload = await req.json();
          const stored = writeStore(payload);
          return Response.json(stored);
        },
      },

      "/api/store/reset": {
        async POST() {
          return Response.json(resetStore());
        },
      },
    },

    development: process.env.NODE_ENV !== "production" && {
      hmr: true,
      console: true,
    },
  });
}

const preferredPort = Number(process.env.PORT || 3000);
const ports = [preferredPort, 5173, 4173, 8080, 9000, 10000, 12000, 15000, 18000, 20000];

globalState.__stagetrackServer?.stop();
globalState.__stagetrackServer = undefined;

let server: StagetrackServer | undefined;
let boundPort = preferredPort;
for (const port of ports) {
  try {
    server = createServer(port);
    boundPort = port;
    break;
  } catch (error) {
    if (!isPortInUse(error)) throw error;
  }
}

if (!server) {
  throw new Error(`Unable to bind a port starting at ${preferredPort}`);
}

globalState.__stagetrackServer = server;

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    globalState.__stagetrackServer?.stop();
    globalState.__stagetrackServer = undefined;
  });
}

process.on("exit", () => {
  closeStore();
  globalState.__stagetrackServer?.stop();
  globalState.__stagetrackServer = undefined;
});

console.log(`🚀 Server running at ${server.url} (port ${boundPort})`);
