import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const headers = readFileSync(resolve("public/_headers"), "utf-8");
const html = readFileSync(resolve("index.html"), "utf-8");
const cspMatch = headers.match(/Content-Security-Policy:\s*([^\n]+)/);
const csp = cspMatch?.[1] ?? "";

function directive(name: string): string {
  return (
    csp
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${name} `)) ?? ""
  );
}

describe("生产 CSP", () => {
  it.each([
    "https://r.jina.ai",
    "https://piston-meta.mojang.com",
    "https://gh.meali.top",
    "https://v4.gh-proxy.org",
    "https://nodejs.org",
    "https://go.dev",
    "https://mirror.lzu.edu.cn",
    "https://mirrors.sdu.edu.cn",
    "https://registry.npmmirror.com",
    "https://speed.cloudflare.com",
    "https://cdn.jsdmirror.com",
  ])("connect-src 放行 %s", (origin) => {
    expect(directive("connect-src")).toContain(origin);
  });

  it("不再允许百度 JSONP 作为可执行脚本源", () => {
    expect(directive("script-src")).not.toContain("https://opendata.baidu.com");
  });

  it("脚本策略不使用 unsafe-inline，并禁止内联事件处理器", () => {
    expect(directive("script-src")).not.toContain("'unsafe-inline'");
    expect(directive("script-src-attr")).toBe("script-src-attr 'none'");
  });

  it("首屏主题脚本通过外部文件加载", () => {
    expect(html).toContain('src="%BASE_URL%theme-init.js"');
    expect(html).not.toContain('onload="this.rel');
  });

  it("版本清单禁止缓存", () => {
    expect(headers).toContain("/version.json");
    expect(headers).toMatch(/\/version\.json\s+Cache-Control: no-store/);
  });

  it("reflect-metadata 仅在证书解析时按需加载", () => {
    expect(html).not.toContain('src="%BASE_URL%reflect-metadata.js"');
  });
});
