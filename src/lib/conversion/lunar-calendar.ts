/**
 * 公历 / 农历互转（1900–2100）。
 *
 * 农历年表数据来自 yize/solarlunar（ISC License）：
 * Copyright (c) 2015, yize
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS.
 *
 * 转换算法为本项目独立实现，使用 UTC 日期差避免本地时区与夏令时影响。
 */
export const LUNAR_MIN_YEAR = 1900;
export const LUNAR_MAX_YEAR = 2100;
export const SOLAR_MIN_KEY = "1900-01-31";
export const SOLAR_MAX_KEY = "2101-01-28";

const DAY_MS = 86_400_000;
const SOLAR_BASE_UTC = Date.UTC(1900, 0, 31);

/** 1900–2100 年农历大小月、闰月信息（每年一项，低位为闰月）。 */
const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0,
  0x055d2, 0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2,
  0x095b0, 0x14977, 0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60,
  0x09570, 0x052f2, 0x04970, 0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60,
  0x186e3, 0x092e0, 0x1c8d7, 0x0c950, 0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4,
  0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557, 0x06ca0, 0x0b550, 0x15355, 0x04da0,
  0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0, 0x0aea6, 0x0ab50, 0x04b60,
  0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0, 0x096d0, 0x04dd5,
  0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6, 0x095b0,
  0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5,
  0x092e0, 0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0,
  0x092d0, 0x0cab5, 0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0,
  0x15176, 0x052b0, 0x0a930, 0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6,
  0x0a4e0, 0x0d260, 0x0ea65, 0x0d530, 0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0,
  0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45, 0x0b5a0, 0x056d0, 0x055b2, 0x049b0,
  0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0, 0x14b63, 0x09370, 0x049f8,
  0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0, 0x092e0, 0x0d2e3,
  0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4, 0x052d0,
  0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4,
  0x0d160, 0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a4d0,
  0x0d150, 0x0f252, 0x0d520,
] as const;

const HEAVENLY_STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const EARTHLY_BRANCHES = [
  "子",
  "丑",
  "寅",
  "卯",
  "辰",
  "巳",
  "午",
  "未",
  "申",
  "酉",
  "戌",
  "亥",
];
const ZODIAC_ANIMALS = [
  "鼠",
  "牛",
  "虎",
  "兔",
  "龙",
  "蛇",
  "马",
  "羊",
  "猴",
  "鸡",
  "狗",
  "猪",
];
export const LUNAR_MONTH_NAMES = [
  "",
  "正月",
  "二月",
  "三月",
  "四月",
  "五月",
  "六月",
  "七月",
  "八月",
  "九月",
  "十月",
  "冬月",
  "腊月",
];
export const LUNAR_DAY_NAMES = [
  "",
  "初一",
  "初二",
  "初三",
  "初四",
  "初五",
  "初六",
  "初七",
  "初八",
  "初九",
  "初十",
  "十一",
  "十二",
  "十三",
  "十四",
  "十五",
  "十六",
  "十七",
  "十八",
  "十九",
  "二十",
  "廿一",
  "廿二",
  "廿三",
  "廿四",
  "廿五",
  "廿六",
  "廿七",
  "廿八",
  "廿九",
  "三十",
];
const WEEKDAY_NAMES = [
  "星期日",
  "星期一",
  "星期二",
  "星期三",
  "星期四",
  "星期五",
  "星期六",
];

export interface SolarDateInfo {
  year: number;
  month: number;
  day: number;
  weekday: number;
  weekdayName: string;
  dateKey: string;
  text: string;
}

export interface LunarDateInfo {
  year: number;
  month: number;
  day: number;
  isLeap: boolean;
  yearGanZhi: string;
  zodiac: string;
  monthName: string;
  dayName: string;
  text: string;
}

export interface CalendarConversion {
  solar: SolarDateInfo;
  lunar: LunarDateInfo;
}

export function getLeapMonth(year: number): number {
  if (!Number.isInteger(year) || year < LUNAR_MIN_YEAR || year > LUNAR_MAX_YEAR) return 0;
  return LUNAR_INFO[year - LUNAR_MIN_YEAR] & 0xf;
}

export function getLeapMonthDays(year: number): number {
  if (!getLeapMonth(year)) return 0;
  return LUNAR_INFO[year - LUNAR_MIN_YEAR] & 0x10000 ? 30 : 29;
}

/** 农历某年某月（非闰月）的天数；闰月请传 isLeap = true。 */
export function getLunarMonthDays(year: number, month: number, isLeap = false): number {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    year < LUNAR_MIN_YEAR ||
    year > LUNAR_MAX_YEAR ||
    month < 1 ||
    month > 12
  ) {
    return 0;
  }
  if (isLeap) return getLeapMonth(year) === month ? getLeapMonthDays(year) : 0;
  return LUNAR_INFO[year - LUNAR_MIN_YEAR] & (0x10000 >> month) ? 30 : 29;
}

function getLunarYearDays(year: number): number {
  const info = LUNAR_INFO[year - LUNAR_MIN_YEAR];
  let days = 348;
  for (let bit = 0x8000; bit >= 0x10; bit >>= 1) {
    if (info & bit) days += 1;
  }
  return days + getLeapMonthDays(year);
}

function isGregorianLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function getGregorianMonthDays(year: number, month: number): number {
  if (month === 2) return isGregorianLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function toDateKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
}

function buildSolarInfo(year: number, month: number, day: number): SolarDateInfo {
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  return {
    year,
    month,
    day,
    weekday,
    weekdayName: WEEKDAY_NAMES[weekday],
    dateKey: toDateKey(year, month, day),
    text: `${year}年${month}月${day}日 ${WEEKDAY_NAMES[weekday]}`,
  };
}

function getYearGanZhi(year: number): { ganZhi: string; zodiac: string } {
  const stem = HEAVENLY_STEMS[(year - 4) % 10];
  const branch = EARTHLY_BRANCHES[(year - 4) % 12];
  const zodiac = ZODIAC_ANIMALS[(year - 4) % 12];
  return { ganZhi: `${stem}${branch}`, zodiac };
}

function buildLunarInfo(
  year: number,
  month: number,
  day: number,
  isLeap: boolean,
): LunarDateInfo {
  const { ganZhi, zodiac } = getYearGanZhi(year);
  const monthName = `${isLeap ? "闰" : ""}${LUNAR_MONTH_NAMES[month]}`;
  const dayName = LUNAR_DAY_NAMES[day];
  return {
    year,
    month,
    day,
    isLeap,
    yearGanZhi: ganZhi,
    zodiac,
    monthName,
    dayName,
    text: `${ganZhi}年 ${monthName}${dayName}`,
  };
}

function daysBetweenUtc(start: number, end: number): number {
  return Math.round((end - start) / DAY_MS);
}

/** 公历 → 农历；超出 1900-01-31 至 2101-01-28 或日期非法时返回 null。 */
export function solarToLunar(
  year: number,
  month: number,
  day: number,
): CalendarConversion | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > getGregorianMonthDays(year, month)
  ) {
    return null;
  }

  const dateKey = toDateKey(year, month, day);
  if (dateKey < SOLAR_MIN_KEY || dateKey > SOLAR_MAX_KEY) return null;

  let offset = daysBetweenUtc(SOLAR_BASE_UTC, Date.UTC(year, month - 1, day));
  let lunarYear = LUNAR_MIN_YEAR;
  for (; lunarYear <= LUNAR_MAX_YEAR; lunarYear += 1) {
    const yearDays = getLunarYearDays(lunarYear);
    if (offset < yearDays) break;
    offset -= yearDays;
  }
  if (lunarYear > LUNAR_MAX_YEAR) return null;

  const leapMonth = getLeapMonth(lunarYear);
  let lunarMonth = 1;
  let isLeap = false;
  while (lunarMonth <= 12) {
    const monthDays = isLeap
      ? getLeapMonthDays(lunarYear)
      : getLunarMonthDays(lunarYear, lunarMonth);
    if (offset < monthDays) break;
    offset -= monthDays;
    if (isLeap) {
      isLeap = false;
      lunarMonth += 1;
    } else if (leapMonth === lunarMonth) {
      isLeap = true;
    } else {
      lunarMonth += 1;
    }
  }
  if (lunarMonth > 12) return null;

  return {
    solar: buildSolarInfo(year, month, day),
    lunar: buildLunarInfo(lunarYear, lunarMonth, offset + 1, isLeap),
  };
}

/** 农历 → 公历；支持闰月，超出 1900–2100 农历年或日期非法时返回 null。 */
export function lunarToSolar(
  year: number,
  month: number,
  day: number,
  isLeap = false,
): CalendarConversion | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < LUNAR_MIN_YEAR ||
    year > LUNAR_MAX_YEAR ||
    month < 1 ||
    month > 12
  ) {
    return null;
  }

  const leapMonth = getLeapMonth(year);
  if (isLeap && leapMonth !== month) return null;

  const monthDays = getLunarMonthDays(year, month, isLeap);
  if (day < 1 || day > monthDays) return null;

  let offset = 0;
  for (let y = LUNAR_MIN_YEAR; y < year; y += 1) {
    offset += getLunarYearDays(y);
  }
  for (let m = 1; m < month; m += 1) {
    offset += getLunarMonthDays(year, m);
    if (leapMonth === m) offset += getLeapMonthDays(year);
  }
  if (isLeap) offset += getLunarMonthDays(year, month);
  offset += day - 1;

  const solarDate = new Date(SOLAR_BASE_UTC + offset * DAY_MS);
  const solarYear = solarDate.getUTCFullYear();
  const solarMonth = solarDate.getUTCMonth() + 1;
  const solarDay = solarDate.getUTCDate();
  const dateKey = toDateKey(solarYear, solarMonth, solarDay);
  if (dateKey < SOLAR_MIN_KEY || dateKey > SOLAR_MAX_KEY) return null;

  return {
    solar: buildSolarInfo(solarYear, solarMonth, solarDay),
    lunar: buildLunarInfo(year, month, day, isLeap),
  };
}

/** 将 YYYY-MM-DD 拆为数字；格式不合法时返回 null。 */
export function parseSolarDateKey(value: string): {
  year: number;
  month: number;
  day: number;
} | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}
