/**
 * 联系方式混淆配置生成脚本（离线工具）
 *
 * 重要：该机制只提高简单爬虫的抓取成本，不提供真正的保密性。
 * 验证题目与答案最终都会暴露给访问者，请勿把必须保密的信息放进 [[secrets]]。
 *
 * 用法（PowerShell 示例）：
 *   $env:CONTACT_QUESTION = "请输入站点暗号"
 *   $env:CONTACT_ANSWER = "仅用于混淆的答案"
 *   $env:CONTACT_EMAIL = "me@example.com"
 *   $env:CONTACT_WECHAT = "your-wechat-id"
 *   node scripts/encrypt-contacts.mjs
 *
 * 联系方式从环境变量读取，避免把邮箱、微信号等明文写入仓库。
 * 生成后只提交 config/contact.toml 中的密文与公开字段。
 */
import { gcm } from "@noble/ciphers/webcrypto.js";
import { randomBytes } from "@noble/ciphers/utils.js";
import { writeFileSync } from "node:fs";

const answer = process.env.CONTACT_ANSWER?.trim() ?? "";
const question = process.env.CONTACT_QUESTION?.trim() ?? "";

if (!answer || !question) {
  console.error("缺少 CONTACT_ANSWER / CONTACT_QUESTION 环境变量");
  process.exit(1);
}

// 联系项清单：secret 会加密写入 [[secrets]]，value/url 会公开写入 [[public]]。
const ITEMS = [
  { type: "email", name: "email", secret: process.env.CONTACT_EMAIL?.trim() ?? "" },
  { type: "wechat", name: "wechat", secret: process.env.CONTACT_WECHAT?.trim() ?? "" },
  {
    type: "github",
    value: process.env.CONTACT_GITHUB_HANDLE?.trim() || "VoidCat",
    url: process.env.CONTACT_GITHUB_URL?.trim() || "https://github.com/voidcatcn",
  },
].filter((item) => item.secret || item.value || item.url);

if (!ITEMS.some((item) => item.secret)) {
  console.error("至少需要通过 CONTACT_EMAIL 或 CONTACT_WECHAT 提供一个联系方式");
  process.exit(1);
}

// 答案字符串 → 16 字节 AES-128 密钥（右侧补 0）
const answerBytes = Buffer.from(answer, "utf8");
const key = new Uint8Array(16);
key.set(answerBytes.subarray(0, 16));

// 加密联系项：独立 nonce 加密（label/icon 随后一并写入 TOML）
const encrypted = {};
for (const item of ITEMS) {
  if (!item.secret) continue;
  const nonce = randomBytes(12);
  const cipher = gcm(key, nonce);
  const ciphertext = await cipher.encrypt(Buffer.from(item.secret, "utf8"));
  encrypted[item.name] = {
    type: item.type,
    name: item.name,
    ciphertext: Buffer.from(ciphertext).toString("base64"),
    nonce: Buffer.from(nonce).toString("base64"),
  };
}

// TOML 字符串转义：双引号与反斜杠
const tomlStr = (v) => '"' + String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
const toml =
  "# ============================================================\n" +
  "# 联系方式配置（由 scripts/encrypt-contacts.mjs 生成）\n" +
  "# ------------------------------------------------------------\n" +
  "# 注意：这只用于提高简单爬虫的抓取成本，不是保密存储。\n" +
  "#\n" +
  "# [[public]]  公开联系：type（预设）+ value（复制）/ url（跳转）\n" +
  "# [[secrets]] 混淆联系：name + type（预设）+ ciphertext + nonce\n" +
  "# label/icon 预设解析见 vite-plugin-contact-data（contact-presets）\n" +
  "# ============================================================\n\n" +
  "# 验证题目（展示给访客，用于解开混淆联系）\n" +
  "question = " +
  tomlStr(question) +
  "\n\n" +
  ITEMS.filter((item) => item.value || item.url)
    .map((item) => {
      const lines = ["[[public]]", "type = " + tomlStr(item.type)];
      if (item.value) lines.push("value = " + tomlStr(item.value));
      if (item.url) lines.push("url = " + tomlStr(item.url));
      return lines.join("\n") + "\n";
    })
    .join("\n") +
  "\n" +
  ITEMS.filter((item) => item.secret)
    .map((item) => {
      const e = encrypted[item.name];
      return (
        [
          "[[secrets]]",
          "type = " + tomlStr(item.type),
          "name = " + tomlStr(item.name),
          "ciphertext = " + tomlStr(e.ciphertext),
          "nonce = " + tomlStr(e.nonce),
        ].join("\n") + "\n"
      );
    })
    .join("\n");

writeFileSync("config/contact.toml", toml, "utf-8");
console.log("✓ 已生成 config/contact.toml");
