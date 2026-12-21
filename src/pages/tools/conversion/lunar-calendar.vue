<script setup lang="ts">
import { computed, ref } from "vue";
import { ArrowLeftRight, CalendarDays } from "@lucide/vue";
import ToolLayout from "@/components/ToolLayout.vue";
import VoidSegmented from "@/components/VoidSegmented.vue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import CopyButton from "@/components/CopyButton.vue";
import VoidDatePicker from "@/components/VoidDatePicker.vue";
import VoidLunarDatePicker from "@/components/VoidLunarDatePicker.vue";
import {
  getLeapMonth,
  getLunarMonthDays,
  LUNAR_MAX_YEAR,
  LUNAR_MIN_YEAR,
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
type LunarValue = Pick<LunarDateInfo, "year" | "month" | "day" | "isLeap">;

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
const lunarValue = ref<LunarValue>({
  year: initialConversion.lunar.year,
  month: initialConversion.lunar.month,
  day: initialConversion.lunar.day,
  isLeap: initialConversion.lunar.isLeap,
});

const conversion = computed<CalendarConversion | null>(() => {
  if (direction.value === "solar-to-lunar") {
    const parsed = parseSolarDateKey(solarValue.value);
    return parsed ? solarToLunar(parsed.year, parsed.month, parsed.day) : null;
  }
  const lunar = lunarValue.value;
  return lunarToSolar(lunar.year, lunar.month, lunar.day, lunar.isLeap);
});

const validationMessage = computed(() => {
  if (direction.value === "solar-to-lunar") {
    if (!solarValue.value) return "请选择公历日期";
    if (!conversion.value) {
      return "该日期超出支持范围（1900-01-31 至 2101-01-28）或格式无效";
    }
    return "";
  }

  const lunar = lunarValue.value;
  if (
    !Number.isInteger(lunar.year) ||
    lunar.year < LUNAR_MIN_YEAR ||
    lunar.year > LUNAR_MAX_YEAR
  ) {
    return `农历年份支持 ${LUNAR_MIN_YEAR}–${LUNAR_MAX_YEAR}`;
  }
  if (lunar.isLeap && getLeapMonth(lunar.year) !== lunar.month) {
    return "所选年份没有这个闰月";
  }
  if (!conversion.value) {
    const monthDays = getLunarMonthDays(lunar.year, lunar.month, lunar.isLeap) || 29;
    return `该农历月仅有 ${monthDays} 天`;
  }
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
  lunarValue.value = {
    year: lunar.year,
    month: lunar.month,
    day: lunar.day,
    isLeap: lunar.isLeap,
  };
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
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 dark:bg-input/30"
      >
        <div class="flex items-center gap-2">
          <ArrowLeftRight class="size-4 text-primary" />
          <h2 class="text-sm font-medium">换算方向</h2>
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
          <CalendarDays class="size-4 text-primary" />
          <h2 class="text-sm font-medium">
            {{ direction === "solar-to-lunar" ? "输入公历日期" : "输入农历日期" }}
          </h2>
        </div>

        <div class="flex flex-col gap-1.5">
          <label
            :for="direction === 'solar-to-lunar' ? 'lunar-solar-date' : 'lunar-date'"
            class="text-xs text-muted-foreground"
          >
            {{ direction === "solar-to-lunar" ? "公历日期" : "农历日期" }}
          </label>
          <div class="flex items-center gap-2">
            <VoidDatePicker
              v-if="direction === 'solar-to-lunar'"
              id="lunar-solar-date"
              v-model="solarValue"
              :min="SOLAR_MIN_KEY"
              :max="SOLAR_MAX_KEY"
              label="公历日期"
              class="min-w-0 flex-1"
            />
            <VoidLunarDatePicker
              v-else
              id="lunar-date"
              v-model="lunarValue"
              :min-year="LUNAR_MIN_YEAR"
              :max-year="LUNAR_MAX_YEAR"
              label="农历日期"
              class="min-w-0 flex-1"
            />
            <Button
              type="button"
              variant="outline"
              class="calendar-control h-10 shrink-0 px-3"
              @click="useToday"
            >
              <CalendarDays class="size-3.5" />
              今天
            </Button>
          </div>
        </div>
        <p class="text-xs text-muted-foreground">
          {{
            direction === "solar-to-lunar"
              ? "支持 1900-01-31 至 2101-01-28，日期按公历自然日换算。"
              : "支持 1900–2100 农历年，含闰月与大小月。"
          }}
        </p>
      </section>

      <Alert v-if="validationMessage" variant="destructive">
        <AlertDescription>{{ validationMessage }}</AlertDescription>
      </Alert>

      <section
        v-else-if="conversion"
        class="calendar-result overflow-hidden rounded-2xl border border-border bg-card dark:bg-input/30"
        aria-live="polite"
      >
        <div class="calendar-result__header">
          <h2 class="calendar-result__title">换算结果</h2>
          <CopyButton :text="resultText" class="calendar-control" />
        </div>

        <div class="calendar-result__body">
          <div class="calendar-result__side calendar-result__side--solar">
            <span class="calendar-result__label">公历日期</span>
            <strong class="calendar-result__value">
              {{ conversion.solar.year }}年{{ conversion.solar.month }}月{{
                conversion.solar.day
              }}日
            </strong>
            <span class="calendar-result__meta">
              <span>{{ conversion.solar.weekdayName }}</span>
              <span aria-hidden="true">·</span>
              <span>{{ conversion.solar.dateKey.replaceAll("-", ".") }}</span>
            </span>
          </div>

          <div class="calendar-result__connector" aria-hidden="true">
            <ArrowLeftRight class="size-4" />
          </div>

          <div class="calendar-result__side calendar-result__side--lunar">
            <span class="calendar-result__label">农历日期</span>
            <strong class="calendar-result__value">
              {{ conversion.lunar.yearGanZhi }}年 · {{ conversion.lunar.monthName
              }}{{ conversion.lunar.dayName }}
            </strong>
            <span class="calendar-result__meta">
              <span>{{ conversion.lunar.zodiac }}年</span>
              <span aria-hidden="true">·</span>
              <span>农历 {{ conversion.lunar.year }} 年</span>
              <template v-if="conversion.lunar.isLeap">
                <span aria-hidden="true">·</span>
                <span>闰月</span>
              </template>
            </span>
          </div>
        </div>

        <p class="calendar-result__note">公历与农历结果同步换算，全程本地计算喵～</p>
      </section>
    </div>
  </ToolLayout>
</template>

<style scoped>
.calendar-control:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 32%, transparent);
}

.calendar-result__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid var(--border);
  padding: 0.65rem 1rem;
}

.calendar-result__title {
  font-size: 0.875rem;
  font-weight: 600;
}

.calendar-result__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 1rem;
  padding: 1rem;
}

.calendar-result__side {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.3rem;
}

.calendar-result__label {
  font-size: 0.7rem;
  font-weight: 650;
  letter-spacing: 0.03em;
}

.calendar-result__side--solar .calendar-result__label {
  color: color-mix(in srgb, var(--brand-cat) 78%, var(--foreground));
}

.calendar-result__side--lunar .calendar-result__label {
  color: color-mix(in srgb, var(--brand-violet) 78%, var(--foreground));
}

.calendar-result__value {
  color: var(--foreground);
  font-size: clamp(1.15rem, 2.6vw, 1.45rem);
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.25;
  text-wrap: balance;
}

.calendar-result__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.calendar-result__connector {
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 1px solid var(--border);
  color: var(--primary);
}

.calendar-result__note {
  border-top: 1px solid var(--border);
  padding: 0.65rem 1rem;
  color: var(--muted-foreground);
  font-size: 0.72rem;
  line-height: 1.5;
}

@media (max-width: 640px) {
  .calendar-result__body {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
  }

  .calendar-result__connector {
    justify-self: center;
    transform: rotate(90deg);
  }
}
</style>
