/**
 * 按需加载 Monaco Editor、语言 Worker 与编辑器字体。
 *
 * 该模块只被在线 IDE 页面动态引用，避免把编辑器内核和字体样式带进全站首屏。
 */
export type MonacoApi = Pick<typeof import("monaco-editor"), "editor" | "Uri">;

const MAPLE_MONO_CSS_URL = "https://fontsapi.zeoseven.com/442/main/result.css";
const FONT_LOAD_TIMEOUT_MS = 4000;

type WorkerKind = "editor" | "json" | "css" | "html" | "typescript";
type WorkerModule = { default: new () => Worker };

const WORKER_LOADERS: Record<WorkerKind, () => Promise<WorkerModule>> = {
  editor: () => import("monaco-editor/editor/editor.worker?worker"),
  json: () => import("monaco-editor/language/json/json.worker?worker"),
  css: () => import("monaco-editor/language/css/css.worker?worker"),
  html: () => import("monaco-editor/language/html/html.worker?worker"),
  typescript: () => import("monaco-editor/language/typescript/ts.worker?worker"),
};

const workerModulePromises = new Map<WorkerKind, Promise<WorkerModule>>();
let monacoPromise: Promise<MonacoApi> | null = null;
let editorFontPromise: Promise<void> | null = null;

function loadWorkerModule(kind: WorkerKind): Promise<WorkerModule> {
  const cached = workerModulePromises.get(kind);
  if (cached) return cached;

  const pending = WORKER_LOADERS[kind]().catch((error: unknown) => {
    workerModulePromises.delete(kind);
    throw error;
  });
  workerModulePromises.set(kind, pending);
  return pending;
}

function workerKindForLabel(label: string): WorkerKind {
  if (label === "json") return "json";
  if (label === "css" || label === "scss" || label === "less") return "css";
  if (label === "html" || label === "handlebars" || label === "razor") return "html";
  if (label === "typescript" || label === "javascript") return "typescript";
  return "editor";
}

function createWorker(label: string): Promise<Worker> {
  return loadWorkerModule(workerKindForLabel(label)).then(
    ({ default: WorkerConstructor }) => new WorkerConstructor(),
  );
}

function configureMonacoEnvironment() {
  globalThis.MonacoEnvironment = {
    getWorker(_workerId: string, label: string) {
      return createWorker(label);
    },
  };
}

/** 仅在进入 IDE 时加载 Maple Mono NF CN，失败时回落到系统等宽字体。 */
export function loadEditorFont(): Promise<void> {
  if (editorFontPromise) return editorFontPromise;
  if (typeof document === "undefined") return Promise.resolve();

  editorFontPromise = new Promise((resolve) => {
    const link = document.createElement("link");
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve();
    };

    const timeout = setTimeout(finish, FONT_LOAD_TIMEOUT_MS);
    link.rel = "stylesheet";
    // 先以打印媒体插入，避免远程字体 CSS 阻塞编辑器首帧；加载完成后再切换。
    link.media = "print";
    link.href = MAPLE_MONO_CSS_URL;
    link.dataset.editorFont = "maple-mono";
    link.onload = () => {
      link.media = "all";
      if (!document.fonts?.load) {
        finish();
        return;
      }

      void document.fonts
        .load('14px "Maple Mono NF CN"', "Maple Mono 编辑器")
        .then(finish)
        .catch(finish);
    };
    link.onerror = finish;
    document.head.appendChild(link);
  });

  return editorFontPromise;
}

export function loadMonaco(): Promise<MonacoApi> {
  if (monacoPromise) return monacoPromise;

  configureMonacoEnvironment();
  monacoPromise = import("./monaco-runtime").then(({ monaco }) => monaco);
  return monacoPromise;
}
