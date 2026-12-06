import { spawn, spawnSync } from "node:child_process";
import { access } from "node:fs/promises";

const ciBrowserArgs = process.env.CI ? ["--no-sandbox", "--disable-dev-shm-usage"] : [];

export async function browserPath() {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (!candidate.includes("/")) {
      const found = spawnSync("which", [candidate], { encoding: "utf8" });
      if (found.status === 0 && found.stdout.trim()) return found.stdout.trim();
      continue;
    }
    try {
      await access(candidate);
      return candidate;
    } catch {
      // Try the next installed browser.
    }
  }
  return "";
}

export function runBrowser(executable, fileUrl, { budget = 4000, timeout = 20000 } = {}) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(executable, [
      ...ciBrowserArgs,
      "--headless=new",
      "--disable-gpu",
      "--allow-file-access-from-files",
      `--virtual-time-budget=${budget}`,
      "--dump-dom",
      fileUrl
    ], { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    const timer = setTimeout(() => {
      child.kill();
      rejectRun(new Error(`browser timeout\n${stderr}`));
    }, timeout);
    child.on("error", (error) => {
      clearTimeout(timer);
      rejectRun(error);
    });
    child.on("exit", (code, signal) => {
      clearTimeout(timer);
      if (code !== 0) {
        rejectRun(new Error(`browser exited with code ${code}${signal ? ` (${signal})` : ""}\n${stderr}\n${stdout}`));
        return;
      }
      resolveRun(stdout);
    });
  });
}

function waitForDevtools(child) {
  return new Promise((resolveEndpoint, rejectEndpoint) => {
    let stderr = "";
    const timer = setTimeout(() => {
      rejectEndpoint(new Error(`devtools timeout\n${stderr}`));
    }, 15000);
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
      const match = stderr.match(/ws:\/\/[^\s]+/);
      if (!match) return;
      clearTimeout(timer);
      resolveEndpoint(match[0]);
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      rejectEndpoint(new Error(`browser exited ${code}\n${stderr}`));
    });
  });
}

function createClient(ws) {
  let nextId = 0;
  const pending = new Map();
  const waits = [];
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
      return;
    }
    for (let index = waits.length - 1; index >= 0; index -= 1) {
      const wait = waits[index];
      if (wait.method === message.method && wait.sessionId === message.sessionId) {
        waits.splice(index, 1);
        wait.resolve(message);
      }
    }
  });
  function send(method, params = {}, sessionId) {
    const id = ++nextId;
    return new Promise((resolveSend, rejectSend) => {
      const timer = setTimeout(() => rejectSend(new Error(`devtools ${method} timeout`)), 15000);
      pending.set(id, (message) => {
        clearTimeout(timer);
        if (message.error) rejectSend(new Error(JSON.stringify(message.error)));
        else resolveSend(message.result);
      });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      ws.send(JSON.stringify(payload));
    });
  }
  function waitFor(method, sessionId) {
    return new Promise((resolveWait) => {
      waits.push({ method, sessionId, resolve: resolveWait });
    });
  }
  return {
    async open(url) {
      const created = await send("Target.createTarget", { url: "about:blank" });
      const attached = await send("Target.attachToTarget", { targetId: created.targetId, flatten: true });
      const sessionId = attached.sessionId;
      await send("Page.enable", {}, sessionId);
      const loaded = waitFor("Page.loadEventFired", sessionId);
      await send("Page.navigate", { url }, sessionId);
      await loaded;
      async function evaluate(expression) {
        const evaluated = await send("Runtime.evaluate", {
          expression,
          awaitPromise: true,
          returnByValue: true
        }, sessionId);
        if (evaluated.exceptionDetails) {
          throw new Error(JSON.stringify(evaluated.exceptionDetails));
        }
        return evaluated.result.value;
      }
      return {
        evaluate,
        async hover(selector) {
          const point = await evaluate(`(() => {
            const element = document.querySelector(${JSON.stringify(selector)});
            if (!element) throw new Error("Missing hover target");
            element.scrollIntoView({ block: "center", inline: "center" });
            const box = element.getBoundingClientRect();
            return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
          })()`);
          await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point }, sessionId);
        },
        async colorScheme(scheme) {
          await send("Emulation.setEmulatedMedia", {
            features: [{ name: "prefers-color-scheme", value: scheme }]
          }, sessionId);
        },
        async cover(expression) {
          await send("Profiler.enable", {}, sessionId);
          await send("Profiler.startPreciseCoverage", { callCount: false, detailed: true }, sessionId);
          try {
            await evaluate(expression);
            const taken = await send("Profiler.takePreciseCoverage", {}, sessionId);
            return taken.result;
          } finally {
            await send("Profiler.stopPreciseCoverage", {}, sessionId);
            await send("Profiler.disable", {}, sessionId);
          }
        }
      };
    }
  };
}

export async function withBrowser(executable, run) {
  const child = spawn(executable, [
    ...ciBrowserArgs,
    "--headless=new",
    "--disable-gpu",
    "--allow-file-access-from-files",
    "--remote-debugging-port=0",
    "about:blank"
  ], { stdio: ["ignore", "pipe", "pipe"] });
  try {
    const endpoint = await waitForDevtools(child);
    const ws = new WebSocket(endpoint);
    await new Promise((resolveOpen, rejectOpen) => {
      ws.addEventListener("open", resolveOpen, { once: true });
      ws.addEventListener("error", () => rejectOpen(new Error("devtools websocket failed")), { once: true });
    });
    try {
      await run(createClient(ws));
    } finally {
      ws.close();
    }
  } finally {
    child.kill();
  }
}
