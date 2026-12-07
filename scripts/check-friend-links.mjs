/**
 * 友链 PR 可达性检测（配合 .github/workflows/friend-links.yml 使用）。
 *
 * 工作流由 pull_request_target 触发（标题以 [友链] 开头），本脚本：
 * 1. 读取受信任基分支的 config/links.toml，全量解析并校验结构（防止配置漂移）
 * 2. 通过 GitHub API 获取该文件的 diff，只提取「新增 / 修改」的友链条目
 * 3. 仅对改动条目的 url 做可达性检测（HEAD，失败回退 GET）
 * 4. 全部通过 → 评论 @voidcatcn 并告知贡献者等待人工审核
 *    任一项失败 → 评论失败详情并退出非 0，让 PR 检查变红
 *
 * 关键设计：只检测 diff 中新增/修改的友链，不检测存量链接——避免历史链接
 * 暂时不可达导致新友链 PR 被误判失败。
 *
 * 安全说明：脚本自包含、不执行 pnpm install，只读取数据文件、调用 GitHub API
 * 与发起网络请求，适合在 pull_request_target 的仓库上下文中安全运行。
 */
import { readFileSync } from "node:fs";
import { lookup as dnsLookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP } from "node:net";
import { pathToFileURL } from "node:url";

/** 友链数据文件（与 vite-plugin-links.ts 保持一致） */
const LINKS_FILE = "config/links.toml";
/** 合法优先级 */
const PRIORITIES = new Set(["high", "default", "low"]);
/** 浏览器风格 UA，降低被站点风控误伤的几率 */
const UA =
  "Mozilla/5.0 (compatible; FriendLinksBot/1.0; +https://github.com/voidcatcn/vchp)";
const MAX_REDIRECTS = 5;

/** 私网、回环、链路本地和保留地址统一拒绝，防止 fork PR 触发 SSRF */
const BLOCKED_ADDRESSES = new BlockList();
for (const [subnet, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
]) {
  BLOCKED_ADDRESSES.addSubnet(subnet, prefix, "ipv4");
}
for (const [subnet, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
]) {
  BLOCKED_ADDRESSES.addSubnet(subnet, prefix, "ipv6");
}

/** 判断地址是否属于需要拒绝的非公网范围 */
export function isBlockedAddress(address) {
  const mappedIpv4 =
    address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i) ??
    address.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (mappedIpv4) {
    const ipv4 =
      mappedIpv4.length === 2
        ? mappedIpv4[1]
        : (() => {
            const high = Number.parseInt(mappedIpv4[1], 16);
            const low = Number.parseInt(mappedIpv4[2], 16);
            return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;
          })();
    return isBlockedAddress(ipv4);
  }
  const family = isIP(address);
  if (family === 4) return BLOCKED_ADDRESSES.check(address, "ipv4");
  if (family === 6) return BLOCKED_ADDRESSES.check(address, "ipv6");
  return true;
}

/** 拒绝本机及常见内网域名后缀 */
export function isBlockedHostname(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return (
    !host.includes(".") ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "local" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  );
}

/** 校验 URL 协议和所有解析地址，返回规范化 URL */
export async function assertPublicHttpUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("URL 不是合法链接");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("URL 仅支持 http/https");
  }
  if (url.username || url.password) {
    throw new Error("URL 不允许包含用户名或密码");
  }

  const rawHostname = url.hostname.toLowerCase();
  const hostname =
    rawHostname.startsWith("[") && rawHostname.endsWith("]")
      ? rawHostname.slice(1, -1)
      : rawHostname;
  if (isIP(hostname)) {
    if (isBlockedAddress(hostname)) {
      throw new Error(`URL 指向非公网地址: ${hostname}`);
    }
    return url;
  }
  if (isBlockedHostname(hostname)) {
    throw new Error(`URL 指向本机或内网域名: ${hostname}`);
  }

  let records;
  try {
    records = await dnsLookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new Error(`无法解析域名: ${hostname}`);
  }
  if (!records.length || records.some((record) => isBlockedAddress(record.address))) {
    throw new Error(`URL 解析到非公网地址: ${hostname}`);
  }
  return url;
}

/** Node HTTP(S) 客户端使用的安全 DNS 回调，连接时再次阻止 DNS rebinding */
function safeLookup(hostname, options, callback) {
  dnsLookup(hostname, { all: true, verbatim: true })
    .then((addresses) => {
      if (
        !addresses.length ||
        addresses.some((record) => isBlockedAddress(record.address))
      ) {
        throw new Error(`域名解析到非公网地址: ${hostname}`);
      }
      if (options?.all) callback(null, addresses);
      else callback(null, addresses[0].address, addresses[0].family);
    })
    .catch((error) => callback(error));
}

/**
 * 解析本仓库友链 TOML 的受约束子集：
 * - [[links]] 数组表头
 * - key = "value" 基本字符串键值（字符串内容交给 JSON.parse 处理转义）
 * - # 注释与空行
 * 遇到无法识别的行直接抛错（宁可失败也不误解析）。
 */
export function parseLinksToml(raw) {
  const links = [];
  let current = null;
  let lineNo = 0;
  for (const line of raw.split(/\r?\n/)) {
    lineNo++;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (trimmed === "[[links]]") {
      current = {};
      links.push(current);
      continue;
    }
    if (!current) {
      throw new Error(`第 ${lineNo} 行：键值对必须位于 [[links]] 表格内`);
    }
    const kv = trimmed.match(/^([A-Za-z_][A-Za-z0-9_-]*)\s*=\s*(".*")$/);
    if (!kv) {
      throw new Error(`第 ${lineNo} 行无法解析（仅支持 key = "value" 形式）`);
    }
    const [, key, quoted] = kv;
    try {
      current[key] = JSON.parse(quoted);
    } catch {
      throw new Error(`第 ${lineNo} 行字符串值无法解析`);
    }
  }
  return links;
}

/** 校验友链结构，返回错误列表（空数组 = 通过） */
export function validateLinks(links) {
  const errors = [];
  links.forEach((link, i) => {
    const label = `第 ${i + 1} 个友链`;
    if (typeof link.name !== "string" || !link.name.trim()) {
      errors.push(`${label}缺少 name`);
    }
    if (typeof link.url !== "string" || !link.url.trim()) {
      errors.push(`${label}缺少 url`);
      return;
    }
    try {
      const u = new URL(link.url);
      if (u.protocol !== "http:" && u.protocol !== "https:") {
        errors.push(`${label} url 仅支持 http/https: ${link.url}`);
      }
    } catch {
      errors.push(`${label} url 不是合法链接: ${link.url}`);
    }
    if (link.priority !== undefined && !PRIORITIES.has(link.priority)) {
      errors.push(`${label} priority 必须是 high/default/low，收到: ${link.priority}`);
    }
    if (link.cover !== undefined) {
      if (typeof link.cover !== "string" || !link.cover.trim()) {
        errors.push(`${label} cover 必须是非空字符串 URL（可缺省）`);
      } else {
        try {
          const cover = new URL(link.cover);
          if (cover.protocol !== "http:" && cover.protocol !== "https:") {
            errors.push(`${label} cover 仅支持 http/https: ${link.cover}`);
          }
        } catch {
          errors.push(`${label} cover 不是合法链接: ${link.cover}`);
        }
      }
    }
  });
  return errors;
}

/**
 * 从 links.toml 的 unified diff 中提取「新增 / 修改」的 [[links]] 条目。
 *
 * 规则：
 * - 块内出现 + 行（新增/修改字段）→ 视为有新增内容，需检测
 * - 字段值：+ 行优先（改动后的值），其次取上下文行（未变部分）
 * - 只删除了字段（无 + 行）或整块被删除 → 不计入：没有需要检测的新链接
 */
export function extractChangedLinks(patch) {
  const blocks = [];
  let current = null;
  for (const rawLine of patch.split(/\r?\n/)) {
    if (
      !rawLine ||
      rawLine.startsWith("diff --git") ||
      rawLine.startsWith("index ") ||
      rawLine.startsWith("@@") ||
      rawLine.startsWith("--- ") ||
      rawLine.startsWith("+++ ")
    ) {
      continue;
    }
    const mark = rawLine[0];
    const body = rawLine.slice(1);
    if (body.trim() === "[[links]]") {
      if (mark === "-") {
        // 块头被删除 → 整个块是删除，不产生待检测条目
        current = null;
      } else {
        current = { fields: {}, touched: mark === "+", hasAdd: mark === "+" };
        blocks.push(current);
      }
      continue;
    }
    if (!current) continue;
    if (mark === "-") {
      current.touched = true; // 块内删除字段 → 视为修改
      continue;
    }
    if (mark === "+") {
      current.touched = true;
      current.hasAdd = true;
    }
    const kv = body.match(/^\s*([A-Za-z_][A-Za-z0-9_-]*)\s*=\s*(".*")\s*$/);
    if (!kv) continue;
    const [, key, quoted] = kv;
    if (mark === "+" || !(key in current.fields)) {
      try {
        current.fields[key] = JSON.parse(quoted);
      } catch {
        // 值无法解析时忽略，交给后续 validateLinks 报错
      }
    }
  }
  // 只返回真正有新增/修改内容的块（仅删除字段/整块删除的不需要检测）
  return blocks.filter((b) => b.touched && b.hasAdd).map((b) => b.fields);
}

/** 获取 links.toml 的 unified diff：GitHub API 优先，本地调试回退 git diff */
async function getDataTomlPatch() {
  const token = process.env.GITHUB_TOKEN;
  const pr = process.env.PR_NUMBER;
  const repo = process.env.GITHUB_REPOSITORY;
  if (token && pr && repo) {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/pulls/${pr}/files?per_page=100&path=${encodeURIComponent(LINKS_FILE)}`,
      {
        headers: {
          authorization: `Bearer ${token}`,
          "x-github-api-version": "2022-11-28",
          "user-agent": "friend-links-checker",
          accept: "application/vnd.github.v3+json",
        },
      },
    );
    if (!res.ok) {
      throw new Error(`获取 PR 文件失败: ${res.status}`);
    }
    const files = await res.json();
    const target = Array.isArray(files)
      ? files.find((f) => f.filename === LINKS_FILE)
      : undefined;
    return target?.patch ?? "";
  }
  // 本地调试回退：与基线分支对比
  try {
    const { execSync } = await import("node:child_process");
    return execSync(`git diff origin/v3...HEAD -- ${LINKS_FILE}`, { encoding: "utf8" });
  } catch {
    return "";
  }
}

/** 对单个 URL 发起一次请求，返回状态码和重定向位置 */
function requestStatus(url, method) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const req = client.request(
      url,
      {
        method,
        timeout: 12_000,
        lookup: safeLookup,
        headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,*/*" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = res.headers.location;
        res.on("error", () => {});
        res.destroy();
        resolve({ status, location });
      },
    );
    req.on("timeout", () => req.destroy(new Error("请求超时")));
    req.on("error", reject);
    req.end();
  });
}

/** 手动跟随重定向，每一跳都重新校验目标地址 */
async function fetchStatus(input, method, redirectCount = 0) {
  const url = await assertPublicHttpUrl(input);
  const { status, location } = await requestStatus(url, method);
  if (status >= 300 && status < 400 && location) {
    if (redirectCount >= MAX_REDIRECTS) throw new Error("重定向次数过多");
    const next = new URL(location, url).href;
    await assertPublicHttpUrl(next);
    return fetchStatus(next, method, redirectCount + 1);
  }
  return status;
}

/** 可达性：HEAD 优先，部分站点拒绝 HEAD 时回退 GET（只读响应头即断开） */
export async function isReachable(url) {
  try {
    if ((await fetchStatus(url, "HEAD")) < 400) return true;
  } catch {
    // HEAD 在部分站点会被直接拒绝，继续尝试 GET。
  }
  try {
    return (await fetchStatus(url, "GET")) < 400;
  } catch {
    return false;
  }
}

/** 评论到 PR（无 GitHub 评论环境时仅打印结果，便于本地调试） */
async function postComment(body) {
  const token = process.env.GITHUB_TOKEN;
  const pr = process.env.PR_NUMBER;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!token || !pr || !repo) {
    console.log("（未检测到 GitHub 评论环境，仅输出结果）\n" + body);
    return;
  }
  const res = await fetch(`https://api.github.com/repos/${repo}/issues/${pr}/comments`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "friend-links-checker",
    },
    body: JSON.stringify({ body }),
  });
  if (!res.ok) {
    throw new Error(`评论失败: ${res.status} ${await res.text()}`);
  }
}

/** 失败出口：评论 + 打印 + 退出非 0 */
async function fail(message) {
  try {
    await postComment(message);
  } catch (err) {
    console.error(err);
  }
  console.error(message);
  process.exit(1);
}

async function main() {
  // 1. 全量解析 + 结构校验：防止 PR 破坏 links.toml（本地解析，不发网络请求）
  let raw;
  try {
    raw = readFileSync(LINKS_FILE, "utf8");
  } catch {
    await fail(`❌ 无法读取 ${LINKS_FILE}，请确认文件存在并已提交喵～`);
  }

  let links;
  try {
    links = parseLinksToml(raw);
  } catch (err) {
    await fail(`❌ 友链 TOML 解析失败\n\n${err.message}\n\n请检查格式后重新推送喵～`);
  }
  const allErrors = validateLinks(links);
  if (allErrors.length > 0) {
    await fail(
      `❌ 友链格式校验未通过\n\n${allErrors.map((e) => `- ${e}`).join("\n")}\n\n请修正后重新推送喵～`,
    );
  }

  // 2. 只取新增 / 修改的友链条目
  let patch;
  try {
    patch = await getDataTomlPatch();
  } catch (err) {
    await fail(`❌ 无法获取 PR 变更：${err.message}`);
  }
  const changed = extractChangedLinks(patch);
  if (changed.length === 0) {
    await fail(
      "❌ 未检测到 config/links.toml 中新增或修改的友链，请修改该文件后重新推送喵～",
    );
  }

  // 3. 校验改动条目的字段
  const changeErrors = validateLinks(changed);
  if (changeErrors.length > 0) {
    await fail(
      `❌ 新增/修改友链格式校验未通过\n\n${changeErrors.map((e) => `- ${e}`).join("\n")}\n\n请修正后重新推送喵～`,
    );
  }

  // 4. 只检测改动条目的可达性
  const results = await Promise.all(
    changed.map(async (link) => ({ link, ok: await isReachable(link.url) })),
  );
  const failed = results.filter((r) => !r.ok);

  if (failed.length > 0) {
    await fail(
      `❌ 友链可达性检测未通过\n\n以下新增/修改的链接无法访问，请检查后修正并重新推送喵～\n\n${failed
        .map((r) => `- [${r.link.name}](${r.link.url})`)
        .join("\n")}`,
    );
  }

  const body = [
    "✅ 友链可达性检测通过！",
    "",
    "本次新增/修改的链接全部可以正常访问：",
    ...results.map((r) => `- [${r.link.name}](${r.link.url})`),
    "",
    "@voidcatcn 站长请进行人工审核喵～",
    "",
    "贡献者辛苦了，请耐心等待人工审核结果喵～",
  ].join("\n");
  await postComment(body);
  console.log("改动链接全部可达，已通知站长等待人工审核");
}

// 仅直接运行时执行检测（被 import 时只导出函数，便于单元测试）
const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  await main();
}
