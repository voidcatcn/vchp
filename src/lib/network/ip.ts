/**
 * IP 归属查询（联网）。
 *
 * 数据源：
 * - 主：百度 opendata（经只读 CORS 代理取 JSON，返回国内省市 + ISP）
 * - 备：ipwho.is（HTTPS + CORS，返回国家/地区/城市）
 * 两个都失败时返回空结果并带错误说明。支持批量查询（并发）。
 */
export interface IpLocation {
  ip: string;
  /** 归属文本（如「广东省深圳市 电信」）；查询失败为空 */
  location: string;
  /** 实际命中的数据源 */
  source: "baidu" | "ipwho" | null;
  error?: string;
}

/** 简单的 IP 格式校验（IPv4） */
export function isValidIp(ip: string): boolean {
  const parts = ip.trim().split(".");
  return (
    parts.length === 4 && parts.every((o) => /^\d{1,3}$/.test(o) && Number(o) <= 255)
  );
}

const BAIDU_API =
  "https://opendata.baidu.com/api.php?query={ip}&co=&resource_id=6006&oe=utf8";
const BAIDU_PROXIES: Array<(target: string) => string> = [
  (target) => `https://api.allorigins.win/raw?url=${encodeURIComponent(target)}`,
  (target) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(target)}`,
];

/** 百度 opendata：通过只读代理取 JSON，避免执行第三方 JSONP 脚本 */
async function queryBaidu(ip: string): Promise<string | null> {
  const target = BAIDU_API.replace("{ip}", encodeURIComponent(ip));
  for (const wrap of BAIDU_PROXIES) {
    try {
      const res = await fetch(wrap(target), {
        signal: AbortSignal.timeout(8000),
        headers: { Accept: "application/json" },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        data?: Array<{ location?: unknown }>;
      };
      const location = data.data?.[0]?.location;
      if (typeof location === "string" && location.trim()) return location.trim();
    } catch {
      // 继续尝试下一个只读代理
    }
  }
  return null;
}

/** ipwho.is：返回国家 / 地区 / 城市 */
async function queryIpwho(ip: string): Promise<string | null> {
  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      success?: boolean;
      country?: string;
      region?: string;
      city?: string;
    };
    if (data.success === false) return null;
    const parts = [data.country, data.region, data.city].filter(
      (x): x is string => typeof x === "string" && x.length > 0,
    );
    return parts.length ? parts.join(" ") : null;
  } catch {
    return null;
  }
}

/** 查询单个 IP 归属 */
export async function lookupIp(ip: string): Promise<IpLocation> {
  const normalized = ip.trim();
  if (!isValidIp(normalized)) {
    return {
      ip: normalized,
      location: "",
      source: null,
      error: "IP 格式不正确",
    };
  }
  const baidu = await queryBaidu(normalized);
  if (baidu) return { ip: normalized, location: baidu, source: "baidu" };
  const ipwho = await queryIpwho(normalized);
  if (ipwho) return { ip: normalized, location: ipwho, source: "ipwho" };
  return {
    ip: normalized,
    location: "",
    source: null,
    error: "查询失败：接口不可达或无结果",
  };
}

/**
 * 批量查询（批处理）。
 * 使用固定并发池限制并行请求数，避免一次输入上百 IP 时触发接口限流。
 */
export async function lookupIps(ips: string[], concurrency = 5): Promise<IpLocation[]> {
  const valid = ips.map((s) => s.trim()).filter(Boolean);
  const results: IpLocation[] = new Array(valid.length);
  let next = 0;
  async function worker() {
    while (next < valid.length) {
      const index = next++;
      results[index] = await lookupIp(valid[index]);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, valid.length) }, () =>
    worker(),
  );
  await Promise.all(workers);
  return results;
}
