/// <reference types="vitest" />
import { execSync } from "node:child_process";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import VueRouter from "vue-router/vite";
import htmlMinifier from "vite-plugin-html-minifier-terser";
import { compression } from "vite-plugin-compression2";
import { generateSitemap } from "./vite-plugin-sitemap.ts";
import { prerenderPosts } from "./vite-plugin-prerender-posts.ts";
import { linksData } from "./vite-plugin-links.ts";
import { rankingsData } from "./vite-plugin-rankings.ts";
import { siteConfig } from "./vite-plugin-site-config.ts";
import { accelerateData } from "./vite-plugin-accelerate.ts";
import { contactData } from "./vite-plugin-contact-data.ts";
import { banners } from "./vite-plugin-banners.ts";
import { integrations } from "./vite-plugin-integrations.ts";
import { generateRssFeed } from "./vite-plugin-rss.ts";
import { defineConfig, type Plugin } from "vitest/config";

/**
 * 读取当前构建对应的 git 提交 ID（短哈希）。
 * 构建环境（本地 / CI）理应存在 git，读取失败时回退为 "unknown"，
 * 保证构建不因 git 缺失而中断。
 */
function getGitCommitId(): string {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

const APP_COMMIT_ID = getGitCommitId();
const APP_BUILD_VERSION =
  APP_COMMIT_ID === "unknown" ? "dev" : APP_COMMIT_ID.replace(/[^A-Za-z0-9_-]/g, "");

/**
 * 生成运行时更新清单，并在开发服务器中提供同一端点。
 * 页面通过 /version.json 判断远端是否已经切换到新的部署。
 */
function versionManifest(version: string): Plugin {
  return {
    name: "version-manifest",
    configureServer(server) {
      server.middlewares.use("/version.json", (_req, res) => {
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(JSON.stringify({ version }));
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify({ version }),
      });
    },
  };
}

export default defineConfig({
  plugins: [
    versionManifest(APP_BUILD_VERSION),
    linksData(),
    rankingsData(),
    siteConfig(),
    accelerateData(),
    contactData(),
    banners(),
    integrations(),
    VueRouter({
      routesFolder: "src/pages",
      dts: "src/route-map.d.ts",
    }),
    vue(),
    tailwindcss(),
    // 保持 Vite 默认的入口 CSS 外链：懒加载 chunk 的预加载清单会复用同一资源。
    // 若只内联并删除 CSS 文件，动态导入会在严格 MIME 检查的部署环境中失败。
    htmlMinifier({
      collapseWhitespace: true,
      removeComments: true,
      removeRedundantAttributes: true,
      removeEmptyAttributes: true,
      removeAttributeQuotes: true,
      removeScriptTypeAttributes: true,
      removeStyleLinkTypeAttributes: true,
      useShortDoctype: true,
      // Monaco 0.58 使用 CSS 嵌套；HTML 压缩器二次处理 CSS 会错误改写选择器。
      minifyCSS: false,
      minifyJS: true,
      collapseBooleanAttributes: true,
      sortAttributes: true,
      sortClassName: true,
      ignoreCustomFragments: [/<%[\s\S]*?%>/, /\{\{[\s\S]*?\}\}/],
    }),
    compression({
      algorithms: ["gzip", "brotliCompress"],
      // include 补充 wasm：@jsquash 编解码器为按需加载的大体积 wasm，
      // brotli/gzip 预压缩副本对传输体积收益显著（issue #249）
      include: [/\.(js|mjs|css|html|svg|wasm|json|txt|xml|ttf|otf)$/i],
      threshold: 1024,
      exclude: [/\.(br|gz|webp|woff2?)$/i],
      deleteOriginalAssets: false,
    }),
    generateSitemap(),
    prerenderPosts(),
    generateRssFeed(),
  ],

  define: {
    // 构建时注入 git 提交 ID 与当前部署版本
    __GIT_COMMIT_ID__: JSON.stringify(APP_COMMIT_ID),
    __APP_BUILD_VERSION__: JSON.stringify(APP_BUILD_VERSION),
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // pandoc-wasm 的 exports 只暴露包根，转换工具需要绕过浏览器入口（它会打包 58MB wasm），
      // 直接导入环境无关的 core.js，由运行时从 CDN 拉取 wasm 二进制
      "pandoc-wasm/core": fileURLToPath(
        new URL("./node_modules/pandoc-wasm/src/core.js", import.meta.url),
      ),
    },
  },

  optimizeDeps: {
    include: [
      "vue",
      "reka-ui",
      "clsx",
      "tailwind-merge",
      "class-variance-authority",
      "@noble/ciphers/webcrypto.js",
      "@noble/ciphers/aes.js",
      "@ffmpeg/ffmpeg",
      "@ffmpeg/util",
    ],
  },

  build: {
    target: "esnext",
    minify: "esbuild",
    cssCodeSplit: true,
    // 压缩阶段丢弃 console/debugger（与原 terser drop_console 等价）
    esbuild: {
      drop: ["console", "debugger"],
    },
    reportCompressedSize: false,
    chunkSizeWarningLimit: 1000,
    cssMinify: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        // 自动按真实动态 import 边界拆分：避免 lucide / reka / vendor 大分组
        // 把懒加载路由才需要的图标、OGL、Giscus 等模块提前塞入首屏。
        // 入口 JS/CSS 文件名额外带部署版本：每次发布都会产生新 URL，
        // 避免旧版 immutable 缓存继续命中，也无需手动修改样式来触发哈希变化。
        entryFileNames: `assets/[name].[hash].${APP_BUILD_VERSION}.js`,
        chunkFileNames: "assets/[name].[hash].js",
        assetFileNames: (assetInfo) => {
          const sourceName = assetInfo.names?.[0] ?? assetInfo.name ?? "";
          return sourceName.endsWith(".css")
            ? `assets/[name].[hash].${APP_BUILD_VERSION}[extname]`
            : "assets/[name].[hash][extname]";
        },
      },
    },
  },

  // Vitest 配置：单源与构建共用。
  // include 覆盖全部 tests/，由 CLI 路径参数（test:unit / test:component /
  // test:build）决定实际跑哪些子目录；不带参数时 `pnpm test` 跑全部。
  test: {
    // Argon2 / ML-KEM 等加密运算在低配机器上可能超过默认 5s，放宽到 30s
    testTimeout: 60_000,
    environment: "happy-dom",
    globals: true,
    include: ["tests/**/*.test.ts"],
    setupFiles: ["./tests/setup.ts"],
    css: false,
    clearMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      reportsDirectory: "coverage",
      include: ["src/**/*.{ts,vue}"],
      exclude: ["src/**/*.d.ts", "src/generated/**", "src/route-map.d.ts"],
    },
  },
});
