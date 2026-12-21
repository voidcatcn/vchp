<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ArrowLeftRight, CalendarDays, RotateCcw } from "@lucide/vue";
import ToolLayout from "@/components/ToolLayout.vue";
import VoidSegmented from "@/components/VoidSegmented.vue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import CopyButton from "@/components/CopyButton.vue";
import {
  getLeapMonth,
  getLunarMonthDays,
  LUNAR_DAY_NAMES,
  LUNAR_MAX_YEAR,
  LUNAR_MIN_YEAR,
  LUNAR_MONTH_NAMES,
  lunarToSolar,
  parseSolarDateKey,
  SOLAR_MAX_KEY,
  SOLAR_MIN_KEY,
  solarToLunar,
  type CalendarConversion,
  type LunarDateInfo,
} from "@/lib/conversion/lunar-calendar";
import { useSeo } from "@/composables/useSeo";

useSeo({
  title: "农历公历转换",
  description:
    "在线公历与农历双向转换，支持 1900–2100 年、闰月、大小月、干支生肖，全程浏览器本地计算。",
  path: "/tools/conversion/lunar-calendar",
});

type Direction = "solar-to-lunar" | "lunar-to-solar";

const FALLBACK_SOLAR_KEY = "2026-02-17";

function localDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function initialSolarKey(): string {
  const today = localDateKey(new Date());
  return today >= SOLAR_MIN_KEY && today <= SOLAR_MAX_KEY ? today : FALLBACK_SOLAR_KEY;
}

function fallbackConversion(): CalendarConversion {
  return solarToLunar(2026, 2, 17)!;
}

const initialConversion =
  (() => {
    const parsed = parseSolarDateKey(initialSolarKey());
    return parsed ? solarToLunar(parsed.year, parsed.month, parsed.day) : null;
  })() ?? fallbackConversion();

const direction = ref<Direction>("solar-to-lunar");
const solarValue = ref(initialConversion.solar.dateKey);
const lunarYear = ref<number | null>(initialConversion.lunar.year);
const lunarMonth = ref(initialConversion.lunar.month);
const lunarDay = ref(initialConversion.lunar.day);
const lunarIsLeap = ref(initialConversion.lunar.isLeap);

const monthOptions = Array.from({ length: 12 }, (_, index) => ({
  value: index + 1,
  label: LUNAR_MONTH_NAMES[index + 1],
}));

const canUseLeap = computed(() => {
  if (lunarYear.value === null || !Number.isInteger(lunarYear.value)) return false;
  return getLeapMonth(lunarYear.value) === lunarMonth.value;
});

const selectedMonthDays = computed(() => {
  if (lunarYear.value === null || !Number.isInteger(lunarYear.value)) return 29;
  return getLunarMonthDays(lunarYear.value, lunarMonth.value, lunarIsLeap.value) || 29;
});

const dayOptions = computed(() =>
  Array.from({ length: selectedMonthDays.value }, (_, index) => ({
    value: index + 1,
    label: LUNAR_DAY_NAMES[index + 1],
  })),
);

watch([lunarYear, lunarMonth, lunarIsLeap], () => {
  if (!canUseLeap.value && lunarIsLeap.value) lunarIsLeap.value = false;
  if (lunarDay.value > selectedMonthDays.value) {
    lunarDay.value = selectedMonthDays.value;
  }
});

const conversion = computed<CalendarConversion | null>(() => {
  if (direction.value === "solar-to-lunar") {
    const parsed = parseSolarDateKey(solarValue.value);
    return parsed ? solarToLunar(parsed.year, parsed.month, parsed.day) : null;
  }
  if (lunarYear.value === null) return null;
  return lunarToSolar(
    lunarYear.value,
    lunarMonth.value,
    lunarDay.value,
    lunarIsLeap.value,
  );
});

const validationMessage = computed(() => {
  if (direction.value === "solar-to-lunar") {
    if (!solarValue.value) return "请选择公历日期";
    if (!conversion.value) {
      return "该日期超出支持范围（1900-01-31 至 2101-01-28）或格式无效";
    }
    return "";
  }

  if (
    lunarYear.value === null ||
    !Number.isInteger(lunarYear.value) ||
    lunarYear.value < LUNAR_MIN_YEAR ||
    lunarYear.value > LUNAR_MAX_YEAR
  ) {
    return `农历年份支持 ${LUNAR_MIN_YEAR}–${LUNAR_MAX_YEAR}`;
  }
  if (lunarIsLeap.value && !canUseLeap.value) return "所选年份没有这个闰月";
  if (!conversion.value) return `该农历月仅有 ${selectedMonthDays.value} 天`;
  return "";
});

const resultText = computed(() => {
  if (!conversion.value) return "";
  const { solar, lunar } = conversion.value;
  return [
    `公历：${solar.text}`,
    `农历：${lunar.year}年 ${lunar.text}${lunar.isLeap ? "（闰月）" : ""}`,
  ].join("\n");
});

function syncLunar(lunar: LunarDateInfo) {
  lunarYear.value = lunar.year;
  lunarMonth.value = lunar.month;
  lunarDay.value = lunar.day;
  lunarIsLeap.value = lunar.isLeap;
}

function setDirection(next: Direction) {
  if (next === direction.value) return;
  const current = conversion.value;

  if (next === "lunar-to-solar" && current) {
    syncLunar(current.lunar);
  } else if (next === "solar-to-lunar" && current) {
    solarValue.value = current.solar.dateKey;
  }

  direction.value = next;
}

function useToday() {
  const parsed = parseSolarDateKey(localDateKey(new Date()));
  const current = parsed ? solarToLunar(parsed.year, parsed.month, parsed.day) : null;
  const target = current ?? fallbackConversion();
  solarValue.value = target.solar.dateKey;
  syncLunar(target.lunar);
}
</script>

<template>
  <ToolLayout
    title="农历公历转换"
    description="公历与农历双向换算，自动处理闰月、大小月与干支生肖喵～"
    back-to="/tools/conversion"
    back-label="返回转换工具"
  >
    <div class="flex w-full max-w-2xl flex-col gap-4">
      <section
        class="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 dark:bg-input/30"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <ArrowLeftRight class="size-4" />
            <h2 class="text-sm font-medium">换算方向</h2>
          </div>
          <Button type="button" variant="outline" size="sm" @click="useToday">
            <RotateCcw class="size-3.5" />
            今天
          </Button>
        </div>
        <VoidSegmented
          :model-value="direction"
          label="换算方向"
          :options="[
            { value: 'solar-to-lunar', label: '公历 → 农历' },
            { value: 'lunar-to-solar', label: '农历 → 公历' },
          ]"
          @update:model-value="
            (value) => setDirection(value as 'solar-to-lunar' | 'lunar-to-solar')
          "
        />
      </section>

      <section
        class="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 dark:bg-input/30"
      >
        <div class="flex items-center gap-2">
          <CalendarDays class="size-4" />
          <h2 class="text-sm font-medium">
            {{ direction === "solar-to-lunar" ? "输入公历日期" : "输入农历日期" }}
          </h2>
        </div>

        <template v-if="direction === 'solar-to-lunar'">
          <label class="flex flex-col gap-1.5">
            <span class="text-xs text-muted-foreground">公历日期</span>
            <Input
              v-model="solarValue"
              type="date"
              :min="SOLAR_MIN_KEY"
              :max="SOLAR_MAX_KEY"
              aria-label="公历日期"
              class="h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
            />
          </label>
          <p class="text-xs text-muted-foreground">
            支持 1900-01-31 至 2101-01-28，日期按公历自然日换算。
          </p>
        </template>

        <template v-else>
          <div class="grid gap-3 sm:grid-cols-[1.1fr_1fr_1fr]">
            <label class="flex flex-col gap-1.5">
              <span class="text-xs text-muted-foreground">农历年份</span>
              <Input
                v-model.number="lunarYear"
                type="number"
                :min="LUNAR_MIN_YEAR"
                :max="LUNAR_MAX_YEAR"
                step="1"
                inputmode="numeric"
                aria-label="农历年份"
                class="h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
              />
            </label>
            <label class="flex flex-col gap-1.5">
              <span class="text-xs text-muted-foreground">月份</span>
              <select
                v-model.number="lunarMonth"
                class="calendar-select"
                aria-label="农历月份"
              >
                <option
                  v-for="option in monthOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </option>
              </select>
            </label>
            <label class="flex flex-col gap-1.5">
              <span class="text-xs text-muted-foreground">日期</span>
              <select
                v-model.number="lunarDay"
                class="calendar-select"
                aria-label="农历日期"
              >
                <option
                  v-for="option in dayOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </option>
              </select>
            </label>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3">
            <label class="flex min-h-7 cursor-pointer items-center gap-2 text-sm">
              <Checkbox v-model="lunarIsLeap" :disabled="!canUseLeap" aria-label="闰月" />
              <span :class="canUseLeap ? 'text-foreground' : 'text-muted-foreground'">
                闰月
              </span>
              <span class="text-xs text-muted-foreground">
                {{
                  canUseLeap ? `本年闰${LUNAR_MONTH_NAMES[lunarMonth]}` : "所选月份无闰月"
                }}
              </span>
            </label>
            <span class="text-xs text-muted-foreground">
              农历 {{ LUNAR_MIN_YEAR }}–{{ LUNAR_MAX_YEAR }} 年
            </span>
          </div>
        </template>
      </section>

      <Alert v-if="validationMessage" variant="destructive">
        <AlertDescription>{{ validationMessage }}</AlertDescription>
      </Alert>

      <section
        v-else-if="conversion"
        class="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 dark:bg-input/30"
        aria-live="polite"
      >
        <div class="calendar-result-grid">
          <div class="calendar-result-card">
            <span class="calendar-result-card__label">公历 · GREGORIAN</span>
            <strong class="calendar-result-card__value">
              {{ conversion.solar.year }}年{{ conversion.solar.month }}月{{
                conversion.solar.day
              }}日
            </strong>
            <span class="calendar-result-card__meta">
              {{ conversion.solar.weekdayName }} ·
              {{ conversion.solar.dateKey.replaceAll("-", ".") }}
            </span>
          </div>

          <div class="calendar-result-divider" aria-hidden="true">
            <ArrowLeftRight class="size-4" />
          </div>

          <div class="calendar-result-card calendar-result-card--lunar">
            <span class="calendar-result-card__label">农历 · LUNAR</span>
            <strong class="calendar-result-card__value">
              {{ conversion.lunar.yearGanZhi }}年 · {{ conversion.lunar.monthName
              }}{{ conversion.lunar.dayName }}
            </strong>
            <span class="calendar-result-card__meta">
              {{ conversion.lunar.zodiac }}年 · 农历 {{ conversion.lunar.year }} 年{{
                conversion.lunar.isLeap ? " · 闰月" : ""
              }}
            </span>
          </div>
        </div>

        <div
          class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3"
        >
          <span class="text-xs text-muted-foreground">
            公历与农历结果同步换算，全程本地计算喵～
          </span>
          <CopyButton :text="resultText" />
        </div>
      </section>
    </div>
  </ToolLayout>
</template>

<style scoped>
.calendar-select {
  width: 100%;
  height: 2.5rem;
  border: 1px solid var(--input);
  border-radius: 0.5rem;
  background: transparent;
  padding: 0 0.75rem;
  color: var(--foreground);
  font: inherit;
  font-size: 0.875rem;
  outline: none;
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease;
}

.calendar-select:focus-visible {
  border-color: var(--ring);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 50%, transparent);
}

.calendar-result-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: stretch;
  gap: 0.85rem;
}

.calendar-result-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.35rem;
  border: 1px solid color-mix(in srgb, var(--brand-cat) 28%, var(--border));
  background: color-mix(in srgb, var(--brand-cat) 5%, transparent);
  padding: 0.9rem;
}

.calendar-result-card--lunar {
  border-color: color-mix(in srgb, var(--brand-violet) 28%, var(--border));
  background: color-mix(in srgb, var(--brand-violet) 5%, transparent);
}

.calendar-result-card__label {
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.6rem;
  font-weight: 650;
  letter-spacing: 0.07em;
}

.calendar-result-card__value {
  color: var(--foreground);
  font-size: clamp(1.1rem, 2.5vw, 1.45rem);
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.25;
  text-wrap: balance;
}

.calendar-result-card__meta {
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  line-height: 1.5;
}

.calendar-result-divider {
  display: grid;
  align-self: center;
  place-items: center;
  width: 2.15rem;
  height: 2.15rem;
  border: 1px solid var(--border);
  color: var(--brand-cat);
}

@media (max-width: 640px) {
  .calendar-result-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .calendar-result-divider {
    justify-self: center;
    transform: rotate(90deg);
  }
}
</style>
