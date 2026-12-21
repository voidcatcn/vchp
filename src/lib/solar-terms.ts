/**
 * 二十四节气：定义、太阳视黄经交节时刻推算与查询。
 *
 * 日期采用 Meeus 低精度太阳视黄经公式迭代求根，精度足以稳定落在北京时间
 * 的节气当日（误差约数分钟）；不依赖外部 API 或时区数据库。
 * 节气从公历 1 月小寒（黄经 285°）起至 12 月冬至（黄经 270°）止。
 */
export type SolarTermSeason = "spring" | "summer" | "autumn" | "winter";

export interface SolarTermDefinition {
  /** 稳定标识，供 URL 预览参数与主题 data 属性使用 */
  readonly id: string;
  readonly name: string;
  readonly pinyin: string;
  readonly season: SolarTermSeason;
  /** 节令主色相（OKLCH hue，0-360） */
  readonly hue: number;
  /** 顶部横幅与节气笺中的一句当令意象 */
  readonly epigraph: string;
  /** 传统三候 */
  readonly pentads: readonly [string, string, string];
  /** 一件轻量、可执行的节气小事 */
  readonly ritual: string;
}

export interface SolarTermOccurrence extends SolarTermDefinition {
  readonly seasonLabel: string;
  readonly year: number;
  /** 北京时间公历月（1-12） */
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  /** 北京时间 YYYY-MM-DD，用于横幅按节气记忆关闭 */
  readonly dateKey: string;
  readonly timeLabel: string;
  /** Unix 毫秒时间戳 */
  readonly timestamp: number;
  /** 立春为 0°、顺时针每节气 15° */
  readonly dialAngle: number;
  /** 立春起算的序号（0-23） */
  readonly dialIndex: number;
  /** 浅色主题主色（配白色前景） */
  readonly lightColor: string;
  /** 深色主题主色（配深色前景） */
  readonly darkColor: string;
}

export const SOLAR_TERM_SEASON_LABELS: Record<SolarTermSeason, string> = {
  spring: "春",
  summer: "夏",
  autumn: "秋",
  winter: "冬",
};

const SOLAR_TERM_DEFINITIONS = [
  {
    id: "xiaohan",
    name: "小寒",
    pinyin: "XIǍO HÁN",
    season: "winter",
    hue: 350,
    epigraph: "雁向北乡，梅香初透",
    pentads: ["雁北乡", "鹊始巢", "雉始雊"],
    ritual: "把窗开一条缝，让冷空气替房间换一口气。",
  },
  {
    id: "dahan",
    name: "大寒",
    pinyin: "DÀ HÁN",
    season: "winter",
    hue: 255,
    epigraph: "寒气之逆，岁暮待春",
    pentads: ["鸡乳", "征鸟厉疾", "水泽腹坚"],
    ritual: "把一年未说完的话，写进一杯热饮里。",
  },
  {
    id: "lichun",
    name: "立春",
    pinyin: "LÌ CHŪN",
    season: "spring",
    hue: 145,
    epigraph: "东风解冻，春气始建",
    pentads: ["东风解冻", "蛰虫始振", "鱼陟负冰"],
    ritual: "咬一口春饼，给新一年留个清脆的开场。",
  },
  {
    id: "yushui",
    name: "雨水",
    pinyin: "YǓ SHUǏ",
    season: "spring",
    hue: 210,
    epigraph: "细雨入夜，草木萌新",
    pentads: ["獭祭鱼", "鸿雁来", "草木萌动"],
    ritual: "听完一场雨再出门，不急着把伞收好。",
  },
  {
    id: "jingzhe",
    name: "惊蛰",
    pinyin: "JĪNG ZHÉ",
    season: "spring",
    hue: 285,
    epigraph: "一声春雷，万物初醒",
    pentads: ["桃始华", "仓庚鸣", "鹰化为鸠"],
    ritual: "整理桌面，也给沉睡的计划翻个土。",
  },
  {
    id: "chunfen",
    name: "春分",
    pinyin: "CHŪN FĒN",
    season: "spring",
    hue: 125,
    epigraph: "昼夜均分，燕子归来",
    pentads: ["玄鸟至", "雷乃发声", "始电"],
    ritual: "把今天分成两半：一半赶路，一半晒太阳。",
  },
  {
    id: "qingming",
    name: "清明",
    pinyin: "QĪNG MÍNG",
    season: "spring",
    hue: 175,
    epigraph: "气清景明，柳色如烟",
    pentads: ["桐始华", "田鼠化为鴽", "虹始见"],
    ritual: "去有树的地方走走，让眼睛换一层新绿。",
  },
  {
    id: "guyu",
    name: "谷雨",
    pinyin: "GǓ YǓ",
    season: "spring",
    hue: 150,
    epigraph: "雨生百谷，春色将尽",
    pentads: ["萍始生", "鸣鸠拂其羽", "戴胜降于桑"],
    ritual: "给自己泡一杯新茶，把春天慢慢喝完。",
  },
  {
    id: "lixia",
    name: "立夏",
    pinyin: "LÌ XIÀ",
    season: "summer",
    hue: 165,
    epigraph: "万物并秀，夏木成阴",
    pentads: ["蝼蝈鸣", "蚯蚓出", "王瓜生"],
    ritual: "找一处树荫坐五分钟，听夏天正式开场。",
  },
  {
    id: "xiaoman",
    name: "小满",
    pinyin: "XIǍO MǍN",
    season: "summer",
    hue: 95,
    epigraph: "麦粒渐满，小得盈满",
    pentads: ["苦菜秀", "靡草死", "麦秋至"],
    ritual: "为已经完成的小事记一笔，不必等万事圆满。",
  },
  {
    id: "mangzhong",
    name: "芒种",
    pinyin: "MÁNG ZHÒNG",
    season: "summer",
    hue: 130,
    epigraph: "有芒之谷，忙种忙收",
    pentads: ["螳螂生", "鵙始鸣", "反舌无声"],
    ritual: "种下一件想做的小事，今天就给它浇水。",
  },
  {
    id: "xiazhi",
    name: "夏至",
    pinyin: "XIÀ ZHÌ",
    season: "summer",
    hue: 45,
    epigraph: "日长之至，万物繁盛",
    pentads: ["鹿角解", "蜩始鸣", "半夏生"],
    ritual: "在一年最长的白天，留十分钟什么也不做。",
  },
  {
    id: "xiaoshu",
    name: "小暑",
    pinyin: "XIǍO SHǓ",
    season: "summer",
    hue: 345,
    epigraph: "温风徐来，荷气满塘",
    pentads: ["温风至", "蟋蟀居宇", "鹰始鸷"],
    ritual: "用一杯凉茶给午后降速，别和热浪抢路。",
  },
  {
    id: "dashu",
    name: "大暑",
    pinyin: "DÀ SHǓ",
    season: "summer",
    hue: 30,
    epigraph: "腐草为萤，热到极处",
    pentads: ["腐草为萤", "土润溽暑", "大雨时行"],
    ritual: "把最热的时候留给一场午睡，醒来再出发。",
  },
  {
    id: "liqiu",
    name: "立秋",
    pinyin: "LÌ QIŪ",
    season: "autumn",
    hue: 75,
    epigraph: "凉风有信，一叶知秋",
    pentads: ["凉风至", "白露生", "寒蝉鸣"],
    ritual: "捡一片落叶夹进书里，和夏天好好道别。",
  },
  {
    id: "chushu",
    name: "处暑",
    pinyin: "CHǓ SHǓ",
    season: "autumn",
    hue: 200,
    epigraph: "暑气渐止，禾黍登场",
    pentads: ["鹰乃祭鸟", "天地始肃", "禾乃登"],
    ritual: "把夏天的风扇收起来，顺手清一清桌面。",
  },
  {
    id: "bailu",
    name: "白露",
    pinyin: "BÁI LÙ",
    season: "autumn",
    hue: 230,
    epigraph: "露凝而白，秋意渐浓",
    pentads: ["鸿雁来", "玄鸟归", "群鸟养羞"],
    ritual: "趁清晨还凉，去看一眼草叶上的光。",
  },
  {
    id: "qiufen",
    name: "秋分",
    pinyin: "QIŪ FĒN",
    season: "autumn",
    hue: 70,
    epigraph: "昼夜再均，桂子飘香",
    pentads: ["雷始收声", "蛰虫坯户", "水始涸"],
    ritual: "把收获和遗憾各写一行，再轻轻合上本子。",
  },
  {
    id: "hanlu",
    name: "寒露",
    pinyin: "HÁN LÙ",
    season: "autumn",
    hue: 50,
    epigraph: "露气寒冷，菊有黄华",
    pentads: ["鸿雁来宾", "雀入大水为蛤", "菊有黄华"],
    ritual: "添一件薄外套，给晚归的自己留盏灯。",
  },
  {
    id: "shuangjiang",
    name: "霜降",
    pinyin: "SHUĀNG JIÀNG",
    season: "autumn",
    hue: 20,
    epigraph: "草木黄落，霜色初染",
    pentads: ["豺乃祭兽", "草木黄落", "蛰虫咸俯"],
    ritual: "吃一颗应季的柿子，把秋天最后一点甜收好。",
  },
  {
    id: "lidong",
    name: "立冬",
    pinyin: "LÌ DŌNG",
    season: "winter",
    hue: 245,
    epigraph: "水始成冰，万物收藏",
    pentads: ["水始冰", "地始冻", "雉入大水为蜃"],
    ritual: "整理衣柜和待办，把不重要的先收起来。",
  },
  {
    id: "xiaoxue",
    name: "小雪",
    pinyin: "XIǍO XUĚ",
    season: "winter",
    hue: 225,
    epigraph: "虹藏不见，初雪可期",
    pentads: ["虹藏不见", "天气上升地气下降", "闭塞而成冬"],
    ritual: "煮一锅热汤，等第一片雪落进消息里。",
  },
  {
    id: "daxue",
    name: "大雪",
    pinyin: "DÀ XUĚ",
    season: "winter",
    hue: 195,
    epigraph: "鹖鴠不鸣，天地素白",
    pentads: ["鹖鴠不鸣", "虎始交", "荔挺出"],
    ritual: "把灯调暖一点，读几页没有任务的书。",
  },
  {
    id: "dongzhi",
    name: "冬至",
    pinyin: "DŌNG ZHÌ",
    season: "winter",
    hue: 60,
    epigraph: "日南至，一阳来复",
    pentads: ["蚯蚓结", "麋角解", "水泉动"],
    ritual: "吃一碗热腾腾的饺子或汤圆，等白昼重新变长。",
  },
] as const satisfies readonly SolarTermDefinition[];

const MS_PER_DAY = 86_400_000;
const UNIX_EPOCH_JULIAN_DAY = 2_440_587.5;
const CHINA_OFFSET_MS = 8 * 60 * 60 * 1000;
const DEG_TO_RAD = Math.PI / 180;
const SOLAR_LONGITUDE_STEP = 0.98564736;
const TERM_YEAR_CACHE = new Map<number, readonly SolarTermOccurrence[]>();

function normalizeDegrees(value: number): number {
  return ((value % 360) + 360) % 360;
}

function angularDelta(value: number): number {
  return ((value + 540) % 360) - 180;
}

/** Meeus 低精度太阳视黄经（度）。 */
function apparentSolarLongitude(julianDay: number): number {
  const t = (julianDay - 2_451_545) / 36_525;
  const meanLongitude = 280.46646 + 36_000.76983 * t + 0.0003032 * t * t;
  const meanAnomaly = (357.52911 + 35_999.05029 * t - 0.0001537 * t * t) * DEG_TO_RAD;
  const equationOfCenter =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(meanAnomaly) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * meanAnomaly) +
    0.000289 * Math.sin(3 * meanAnomaly);
  const omega = (125.04 - 1934.136 * t) * DEG_TO_RAD;
  return normalizeDegrees(
    meanLongitude + equationOfCenter - 0.00569 - 0.00478 * Math.sin(omega),
  );
}

/** 给定公历年与节气序号（小寒 0 → 冬至 23），求交节 Unix 毫秒时间戳。 */
function solarTermTimestamp(year: number, index: number): number {
  const targetLongitude = normalizeDegrees(285 + index * 15);
  const januarySixJulianDay = Date.UTC(year, 0, 6) / MS_PER_DAY + UNIX_EPOCH_JULIAN_DAY;
  let julianDay = januarySixJulianDay + index * (365.2422 / 24);

  for (let iteration = 0; iteration < 8; iteration += 1) {
    const delta = angularDelta(targetLongitude - apparentSolarLongitude(julianDay));
    julianDay += delta / SOLAR_LONGITUDE_STEP;
  }

  return (julianDay - UNIX_EPOCH_JULIAN_DAY) * MS_PER_DAY;
}

function createOccurrence(
  definition: (typeof SOLAR_TERM_DEFINITIONS)[number],
  index: number,
  year: number,
): SolarTermOccurrence {
  const timestamp = solarTermTimestamp(year, index);
  const china = new Date(timestamp + CHINA_OFFSET_MS);
  const month = china.getUTCMonth() + 1;
  const day = china.getUTCDate();
  const dialIndex = (index - 2 + 24) % 24;

  return {
    ...definition,
    seasonLabel: SOLAR_TERM_SEASON_LABELS[definition.season],
    year,
    month,
    day,
    hour: china.getUTCHours(),
    minute: china.getUTCMinutes(),
    dateKey: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    timeLabel: `${String(china.getUTCHours()).padStart(2, "0")}:${String(china.getUTCMinutes()).padStart(2, "0")}`,
    timestamp,
    dialAngle: dialIndex * 15,
    dialIndex,
    lightColor: `oklch(0.46 0.11 ${definition.hue})`,
    darkColor: `oklch(0.80 0.085 ${definition.hue})`,
  };
}

/** 返回某公历年的全部 24 个节气（按小寒 → 冬至排列，带缓存）。 */
export function getSolarTermsForYear(year: number): readonly SolarTermOccurrence[] {
  const cached = TERM_YEAR_CACHE.get(year);
  if (cached) return cached;
  const terms = SOLAR_TERM_DEFINITIONS.map((definition, index) =>
    createOccurrence(definition, index, year),
  );
  TERM_YEAR_CACHE.set(year, terms);
  return terms;
}

function chinaCalendarDate(date: Date): { year: number; month: number; day: number } {
  const shifted = new Date(date.getTime() + CHINA_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

/** 某时刻对应的北京时间公历年。 */
export function getChinaYear(date: Date = new Date()): number {
  return chinaCalendarDate(date).year;
}

/** 仅在节气当日（北京时间）返回对应节气，否则返回 null。 */
export function getSolarTermForDate(date: Date = new Date()): SolarTermOccurrence | null {
  const { year, month, day } = chinaCalendarDate(date);
  return (
    getSolarTermsForYear(year).find((term) => term.month === month && term.day === day) ??
    null
  );
}

/** 返回距离给定时刻最近的节气（用于 ?egg=cn_jieqi 任意日期预览）。 */
export function getNearestSolarTerm(date: Date = new Date()): SolarTermOccurrence {
  const year = getChinaYear(date);
  const candidates = [
    getSolarTermsForYear(year - 1).at(-1)!,
    ...getSolarTermsForYear(year),
    getSolarTermsForYear(year + 1)[0],
  ];
  return candidates.reduce((closest, term) =>
    Math.abs(term.timestamp - date.getTime()) <
    Math.abs(closest.timestamp - date.getTime())
      ? term
      : closest,
  );
}

/** 按标识查找某公历年的节气。 */
export function getSolarTermById(id: string, year: number): SolarTermOccurrence | null {
  return getSolarTermsForYear(year).find((term) => term.id === id) ?? null;
}

/**
 * 解析页面查询参数：
 * - 无 egg：仅节气当日触发；
 * - egg=<baseEgg>：预览距离当前最近的节气；
 * - egg=<baseEgg>_<id>：预览当年指定节气。
 */
export function resolveSolarTermFromSearch(
  search: string,
  baseEgg: string,
  now: Date = new Date(),
): SolarTermOccurrence | null {
  const egg = new URLSearchParams(search).get("egg");
  if (egg === null) return getSolarTermForDate(now);
  if (egg === baseEgg) return getNearestSolarTerm(now);
  if (!egg.startsWith(`${baseEgg}_`)) return null;
  const id = egg.slice(baseEgg.length + 1);
  return getSolarTermById(id, getChinaYear(now));
}
