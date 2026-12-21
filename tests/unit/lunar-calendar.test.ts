/**
 * 公历 / 农历互转单元测试。
 *
 * 覆盖：1900–2100 边界、春节、闰月、干支生肖与非法日期校验。
 */
import { describe, expect, it } from "vitest";
import {
  getLeapMonth,
  getLeapMonthDays,
  getLunarMonthDays,
  LUNAR_MAX_YEAR,
  LUNAR_MIN_YEAR,
  lunarToSolar,
  parseSolarDateKey,
  SOLAR_MAX_KEY,
  SOLAR_MIN_KEY,
  solarToLunar,
} from "@/lib/conversion/lunar-calendar";

describe("公历 → 农历", () => {
  it("1900-01-31 是农历 1900 年正月初一（庚子鼠年）", () => {
    const result = solarToLunar(1900, 1, 31);
    expect(result).not.toBeNull();
    expect(result?.lunar).toMatchObject({
      year: 1900,
      month: 1,
      day: 1,
      isLeap: false,
      yearGanZhi: "庚子",
      zodiac: "鼠",
      monthName: "正月",
      dayName: "初一",
    });
    expect(result?.solar.dateKey).toBe(SOLAR_MIN_KEY);
  });

  it("识别春节与干支生肖", () => {
    expect(solarToLunar(2024, 2, 10)?.lunar).toMatchObject({
      year: 2024,
      month: 1,
      day: 1,
      yearGanZhi: "甲辰",
      zodiac: "龙",
      monthName: "正月",
      dayName: "初一",
    });
    expect(solarToLunar(2026, 2, 17)?.lunar).toMatchObject({
      year: 2026,
      month: 1,
      day: 1,
      yearGanZhi: "丙午",
      zodiac: "马",
    });
  });

  it("正确处理闰二月、闰四月与闰六月", () => {
    expect(solarToLunar(2023, 3, 22)?.lunar).toMatchObject({
      year: 2023,
      month: 2,
      day: 1,
      isLeap: true,
      monthName: "闰二月",
    });
    expect(solarToLunar(2020, 5, 23)?.lunar).toMatchObject({
      year: 2020,
      month: 4,
      day: 1,
      isLeap: true,
      monthName: "闰四月",
    });
    expect(solarToLunar(2025, 7, 25)?.lunar).toMatchObject({
      year: 2025,
      month: 6,
      day: 1,
      isLeap: true,
      monthName: "闰六月",
    });
  });

  it("支持范围末端 2101-01-28，超出范围或非法日期返回 null", () => {
    const last = solarToLunar(2101, 1, 28);
    expect(last?.lunar).toMatchObject({ year: 2100, month: 12, day: 29 });
    expect(last?.solar.dateKey).toBe(SOLAR_MAX_KEY);

    expect(solarToLunar(1900, 1, 30)).toBeNull();
    expect(solarToLunar(2101, 1, 29)).toBeNull();
    expect(solarToLunar(2026, 2, 30)).toBeNull();
  });
});

describe("农历 → 公历", () => {
  it("正月初一与闰月初一可正确还原公历", () => {
    expect(lunarToSolar(2026, 1, 1)?.solar.dateKey).toBe("2026-02-17");
    expect(lunarToSolar(2020, 4, 1, true)?.solar.dateKey).toBe("2020-05-23");
    expect(lunarToSolar(2025, 6, 1, true)?.solar.dateKey).toBe("2025-07-25");
  });

  it("非法闰月、越界日期与超范围年份返回 null", () => {
    expect(lunarToSolar(2026, 6, 1, true)).toBeNull();
    expect(lunarToSolar(2026, 1, 31)).toBeNull();
    expect(lunarToSolar(1899, 1, 1)).toBeNull();
    expect(lunarToSolar(2101, 1, 1)).toBeNull();
  });

  it("农历年表提供闰月与大小月天数", () => {
    expect(getLeapMonth(2020)).toBe(4);
    expect(getLeapMonthDays(2020)).toBe(29);
    expect(getLeapMonth(2026)).toBe(0);
    expect(getLeapMonthDays(2026)).toBe(0);
    expect(getLunarMonthDays(2020, 4)).toBe(30);
    expect(getLunarMonthDays(2020, 4, true)).toBe(29);
    expect(getLunarMonthDays(2026, 1, true)).toBe(0);
  });

  it("日期解析与往返转换保持一致", () => {
    expect(parseSolarDateKey("2026-02-17")).toEqual({ year: 2026, month: 2, day: 17 });
    expect(parseSolarDateKey("2026-2-17")).toBeNull();

    for (const [year, month, day] of [
      [1900, 1, 31],
      [2020, 5, 23],
      [2023, 3, 22],
      [2026, 12, 18],
      [2101, 1, 28],
    ] as const) {
      const lunar = solarToLunar(year, month, day)!.lunar;
      const roundTrip = lunarToSolar(lunar.year, lunar.month, lunar.day, lunar.isLeap);
      expect(roundTrip?.solar.dateKey).toBe(
        `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      );
    }
    expect(LUNAR_MIN_YEAR).toBe(1900);
    expect(LUNAR_MAX_YEAR).toBe(2100);
  });
});
