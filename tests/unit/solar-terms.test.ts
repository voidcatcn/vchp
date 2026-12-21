/**
 * 二十四节气：日期推算、查询预览、主题注入。
 */
import { afterEach, describe, expect, it } from "vitest";
import {
  getNearestSolarTerm,
  getSolarTermById,
  getSolarTermForDate,
  getSolarTermsForYear,
  resolveSolarTermFromSearch,
} from "@/lib/solar-terms";
import { applySolarTermTheme, SOLAR_TERM_CLASS, SOLAR_TERM_EGG } from "@/lib/festival";

afterEach(() => {
  document.documentElement.classList.remove(SOLAR_TERM_CLASS);
  delete document.documentElement.dataset.solarTerm;
  document.documentElement.style.removeProperty("--solar-primary");
  document.documentElement.style.removeProperty("--solar-primary-dark");
});

describe("二十四节气推算", () => {
  it("2026 年 24 个节气均落在正确的北京时间日期", () => {
    const terms = getSolarTermsForYear(2026);
    expect(terms).toHaveLength(24);
    expect(terms.map((term) => [term.id, term.month, term.day])).toEqual([
      ["xiaohan", 1, 5],
      ["dahan", 1, 20],
      ["lichun", 2, 4],
      ["yushui", 2, 18],
      ["jingzhe", 3, 5],
      ["chunfen", 3, 20],
      ["qingming", 4, 5],
      ["guyu", 4, 20],
      ["lixia", 5, 5],
      ["xiaoman", 5, 21],
      ["mangzhong", 6, 5],
      ["xiazhi", 6, 21],
      ["xiaoshu", 7, 7],
      ["dashu", 7, 23],
      ["liqiu", 8, 7],
      ["chushu", 8, 23],
      ["bailu", 9, 7],
      ["qiufen", 9, 23],
      ["hanlu", 10, 8],
      ["shuangjiang", 10, 23],
      ["lidong", 11, 7],
      ["xiaoxue", 11, 22],
      ["daxue", 12, 7],
      ["dongzhi", 12, 22],
    ]);

    const lichun = getSolarTermById("lichun", 2026);
    expect(lichun?.dateKey).toBe("2026-02-04");
    expect(lichun?.timeLabel).toBe("03:55");
  });

  it("节气罗盘从立春 0° 起，四季节点各相隔 90°", () => {
    const byId = new Map(getSolarTermsForYear(2026).map((term) => [term.id, term]));
    expect(byId.get("lichun")?.dialAngle).toBe(0);
    expect(byId.get("chunfen")?.dialAngle).toBe(45);
    expect(byId.get("xiazhi")?.dialAngle).toBe(135);
    expect(byId.get("qiufen")?.dialAngle).toBe(225);
    expect(byId.get("dongzhi")?.dialAngle).toBe(315);
    expect(byId.get("dahan")?.dialAngle).toBe(345);
  });

  it("仅在节气当日自动命中，非节气日不触发", () => {
    expect(getSolarTermForDate(new Date("2026-02-04T00:00:00+08:00"))?.id).toBe("lichun");
    expect(getSolarTermForDate(new Date("2026-02-05T00:00:00+08:00"))).toBeNull();
  });

  it("最近节气可跨公历年边界", () => {
    expect(getNearestSolarTerm(new Date("2026-01-02T12:00:00+08:00")).id).toBe("xiaohan");
    expect(getNearestSolarTerm(new Date("2026-12-30T12:00:00+08:00")).id).toBe("xiaohan");
  });

  it("查询参数支持指定节气、最近节气与忽略其它彩蛋参数", () => {
    const now = new Date("2026-12-18T12:00:00+08:00");
    expect(
      resolveSolarTermFromSearch(`?egg=${SOLAR_TERM_EGG}_dongzhi`, SOLAR_TERM_EGG, now)
        ?.id,
    ).toBe("dongzhi");
    expect(
      resolveSolarTermFromSearch(`?egg=${SOLAR_TERM_EGG}`, SOLAR_TERM_EGG, now)?.id,
    ).toBe("dongzhi");
    expect(
      resolveSolarTermFromSearch("?egg=cn_birthday", SOLAR_TERM_EGG, now),
    ).toBeNull();
    expect(
      resolveSolarTermFromSearch(`?egg=${SOLAR_TERM_EGG}_unknown`, SOLAR_TERM_EGG, now),
    ).toBeNull();
  });

  it("应用与清理节气主题 class、data 和色板变量", () => {
    const term = getSolarTermById("lichun", 2026)!;
    applySolarTermTheme(term);
    expect(document.documentElement.classList.contains(SOLAR_TERM_CLASS)).toBe(true);
    expect(document.documentElement.dataset.solarTerm).toBe("lichun");
    expect(document.documentElement.style.getPropertyValue("--solar-primary")).toBe(
      term.lightColor,
    );
    expect(document.documentElement.style.getPropertyValue("--solar-primary-dark")).toBe(
      term.darkColor,
    );

    applySolarTermTheme(null);
    expect(document.documentElement.classList.contains(SOLAR_TERM_CLASS)).toBe(false);
    expect(document.documentElement.dataset.solarTerm).toBeUndefined();
    expect(document.documentElement.style.getPropertyValue("--solar-primary")).toBe("");
    expect(document.documentElement.style.getPropertyValue("--solar-primary-dark")).toBe(
      "",
    );
  });
});
