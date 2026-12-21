<script setup lang="ts">
import { computed, nextTick, ref, watch, type HTMLAttributes } from "vue";
import { ChevronDown, ChevronLeft, ChevronRight, MoonStar } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  getLeapMonth,
  getLunarMonthDays,
  LUNAR_DAY_NAMES,
  LUNAR_MONTH_NAMES,
  lunarToSolar,
  solarToLunar,
  type LunarDateInfo,
} from "@/lib/conversion/lunar-calendar";

type LunarSelection = Pick<LunarDateInfo, "year" | "month" | "day" | "isLeap">;

interface LunarMonthOption {
  key: string;
  month: number;
  isLeap: boolean;
  label: string;
}

interface LunarDayCell {
  day: number;
  name: string;
  solarDay: number;
  solarText: string;
}

const props = defineProps<{
  id?: string;
  modelValue: LunarSelection;
  minYear: number;
  maxYear: number;
  label: string;
  class?: HTMLAttributes["class"];
}>();

const emit = defineEmits<{ "update:modelValue": [value: LunarSelection] }>();

const WEEKDAY_SHORT = ["一", "二", "三", "四", "五", "六", "日"];

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function monthOptionsForYear(year: number): LunarMonthOption[] {
  const leapMonth = getLeapMonth(year);
  const options: LunarMonthOption[] = [];
  for (let month = 1; month <= 12; month += 1) {
    options.push({
      key: `${month}-regular`,
      month,
      isLeap: false,
      label: LUNAR_MONTH_NAMES[month],
    });
    if (leapMonth === month) {
      options.push({
        key: `${month}-leap`,
        month,
        isLeap: true,
        label: `闰${LUNAR_MONTH_NAMES[month]}`,
      });
    }
  }
  return options;
}

function validSelection(value: LunarSelection): LunarSelection | null {
  if (
    value.year < props.minYear ||
    value.year > props.maxYear ||
    value.month < 1 ||
    value.month > 12
  ) {
    return null;
  }
  if (value.isLeap && getLeapMonth(value.year) !== value.month) {
    return null;
  }
  const maxDay = getLunarMonthDays(value.year, value.month, value.isLeap);
  if (value.day < 1 || value.day > maxDay) return null;
  return value;
}

const today = new Date();
const todayLunar = solarToLunar(
  today.getFullYear(),
  today.getMonth() + 1,
  today.getDate(),
)?.lunar;
const initial = validSelection(props.modelValue) ?? {
  year: clamp(todayLunar?.year ?? props.minYear, props.minYear, props.maxYear),
  month: todayLunar?.month ?? 1,
  day: todayLunar?.day ?? 1,
  isLeap: todayLunar?.isLeap ?? false,
};

const open = ref(false);
const viewYear = ref(initial.year);
const viewMonth = ref(initial.month);
const viewIsLeap = ref(initial.isLeap);
const focusedDay = ref(initial.day);
const contentRef = ref<HTMLDivElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);

const yearOptions = computed(() =>
  Array.from(
    { length: props.maxYear - props.minYear + 1 },
    (_, index) => props.minYear + index,
  ),
);

const selectedYear = computed({
  get: () => viewYear.value,
  set: (year: number) => setViewYear(Number(year)),
});

const currentMonthOptions = computed(() => monthOptionsForYear(viewYear.value));

const selectedMonthKey = computed({
  get: () => `${viewMonth.value}-${viewIsLeap.value ? "leap" : "regular"}`,
  set: (key: string) => {
    const option = currentMonthOptions.value.find((item) => item.key === key);
    if (option) setView(option.month, option.isLeap);
  },
});

const currentMonthIndex = computed(() =>
  currentMonthOptions.value.findIndex(
    (option) => option.month === viewMonth.value && option.isLeap === viewIsLeap.value,
  ),
);

const canGoPrev = computed(
  () => currentMonthIndex.value > 0 || viewYear.value > props.minYear,
);
const canGoNext = computed(
  () =>
    currentMonthIndex.value < currentMonthOptions.value.length - 1 ||
    viewYear.value < props.maxYear,
);

const currentMonthDays = computed(
  () => getLunarMonthDays(viewYear.value, viewMonth.value, viewIsLeap.value) || 29,
);

const viewYearInfo = computed(() => lunarToSolar(viewYear.value, 1, 1, false)?.lunar);

const calendarMonth = computed(() => {
  const firstDay = lunarToSolar(viewYear.value, viewMonth.value, 1, viewIsLeap.value);
  const firstWeekday = firstDay?.solar.weekday ?? 0;
  const mondayOffset = (firstWeekday + 6) % 7;
  const totalDays = currentMonthDays.value;
  const weekCount = Math.ceil((mondayOffset + totalDays) / 7);

  const cells = Array.from({ length: weekCount * 7 }, (_, index): LunarDayCell | null => {
    const day = index - mondayOffset + 1;
    if (day < 1 || day > totalDays) return null;
    const conversion = lunarToSolar(
      viewYear.value,
      viewMonth.value,
      day,
      viewIsLeap.value,
    );
    return {
      day,
      name: LUNAR_DAY_NAMES[day],
      solarDay: conversion?.solar.day ?? 0,
      solarText: conversion?.solar.text ?? "",
    };
  });

  return { cells, weekCount };
});

const displayValue = computed(() => {
  const value = props.modelValue;
  if (!validSelection(value)) return "选择农历日期";
  const monthName = `${value.isLeap ? "闰" : ""}${LUNAR_MONTH_NAMES[value.month]}`;
  return `${value.year}年 ${monthName}${LUNAR_DAY_NAMES[value.day]}`;
});

function setView(month: number, isLeap: boolean, preferredDay = focusedDay.value) {
  const safeMonth = clamp(month, 1, 12);
  const safeLeap = isLeap && getLeapMonth(viewYear.value) === safeMonth;
  viewMonth.value = safeMonth;
  viewIsLeap.value = safeLeap;
  const maxDay = getLunarMonthDays(viewYear.value, safeMonth, safeLeap) || 29;
  focusedDay.value = clamp(preferredDay, 1, maxDay);
}

function setViewYear(year: number) {
  const safeYear = clamp(year, props.minYear, props.maxYear);
  const keepLeap = viewIsLeap.value && getLeapMonth(safeYear) === viewMonth.value;
  viewYear.value = safeYear;
  viewIsLeap.value = keepLeap;
  const maxDay = getLunarMonthDays(safeYear, viewMonth.value, keepLeap) || 29;
  focusedDay.value = clamp(focusedDay.value, 1, maxDay);
}

function syncViewFromValue() {
  const value = validSelection(props.modelValue) ?? initial;
  viewYear.value = value.year;
  viewMonth.value = value.month;
  viewIsLeap.value = value.isLeap;
  focusedDay.value = value.day;
}

function shiftMonth(delta: number): boolean {
  const options = currentMonthOptions.value;
  const nextIndex = currentMonthIndex.value + delta;
  if (nextIndex >= 0 && nextIndex < options.length) {
    const option = options[nextIndex];
    if (option) {
      setView(option.month, option.isLeap);
      return true;
    }
  }

  if (nextIndex < 0 && viewYear.value > props.minYear) {
    viewYear.value -= 1;
    const previousOptions = monthOptionsForYear(viewYear.value);
    const option = previousOptions.at(-1);
    if (option) {
      setView(option.month, option.isLeap);
      return true;
    }
  }

  if (nextIndex >= options.length && viewYear.value < props.maxYear) {
    viewYear.value += 1;
    setView(1, false, 1);
    return true;
  }

  return false;
}

function selectDate(cell: LunarDayCell) {
  emit("update:modelValue", {
    year: viewYear.value,
    month: viewMonth.value,
    day: cell.day,
    isLeap: viewIsLeap.value,
  });
  open.value = false;
}

function isSelected(cell: LunarDayCell): boolean {
  const value = props.modelValue;
  return (
    value.year === viewYear.value &&
    value.month === viewMonth.value &&
    value.isLeap === viewIsLeap.value &&
    value.day === cell.day
  );
}

function isToday(cell: LunarDayCell): boolean {
  return Boolean(
    todayLunar &&
    todayLunar.year === viewYear.value &&
    todayLunar.month === viewMonth.value &&
    todayLunar.isLeap === viewIsLeap.value &&
    todayLunar.day === cell.day,
  );
}

function dayAriaLabel(cell: LunarDayCell): string {
  const monthName = `${viewIsLeap.value ? "闰" : ""}${LUNAR_MONTH_NAMES[viewMonth.value]}`;
  return `农历${viewYear.value}年${monthName}${cell.name}，公历${cell.solarText}`;
}

function focusDay(day: number) {
  void nextTick(() => {
    const target = contentRef.value?.querySelector<HTMLButtonElement>(
      `[data-lunar-day="${day}"]`,
    );
    if (target) {
      target.focus();
      return;
    }
    requestAnimationFrame(() => {
      contentRef.value
        ?.querySelector<HTMLButtonElement>(`[data-lunar-day="${day}"]`)
        ?.focus();
    });
  });
}

function handleOpenAutoFocus(event: Event) {
  event.preventDefault();
  syncViewFromValue();
  focusDay(focusedDay.value);
}

function handleCloseAutoFocus(event: Event) {
  event.preventDefault();
  triggerRef.value?.focus();
}

function moveFocusToDay(day: number) {
  focusedDay.value = clamp(day, 1, currentMonthDays.value);
  focusDay(focusedDay.value);
}

function moveFocusByMonths(delta: number) {
  if (!shiftMonth(delta)) return;
  focusDay(focusedDay.value);
}

function onDayKeydown(event: KeyboardEvent) {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveFocusToDay(focusedDay.value - 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    moveFocusToDay(focusedDay.value + 1);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    moveFocusToDay(focusedDay.value - 7);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    moveFocusToDay(focusedDay.value + 7);
  } else if (event.key === "Home") {
    event.preventDefault();
    moveFocusToDay(1);
  } else if (event.key === "End") {
    event.preventDefault();
    moveFocusToDay(currentMonthDays.value);
  } else if (event.key === "PageUp") {
    event.preventDefault();
    moveFocusByMonths(-1);
  } else if (event.key === "PageDown") {
    event.preventDefault();
    moveFocusByMonths(1);
  }
}

watch(
  () => props.modelValue,
  (value) => {
    const valid = validSelection(value);
    if (!valid) return;
    focusedDay.value = valid.day;
    if (open.value) syncViewFromValue();
  },
  { deep: true },
);
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <button
        :id="props.id"
        ref="triggerRef"
        type="button"
        :aria-label="props.label"
        :class="cn('lunar-trigger', props.class)"
      >
        <span class="lunar-trigger__value">
          <MoonStar class="lunar-trigger__icon size-4 shrink-0 text-primary" />
          <span class="lunar-trigger__date">{{ displayValue }}</span>
        </span>
        <ChevronDown
          class="size-4 shrink-0 text-muted-foreground transition-transform duration-150"
          :class="open ? 'rotate-180' : ''"
        />
      </button>
    </PopoverTrigger>

    <PopoverContent
      align="start"
      :side-offset="8"
      :collision-padding="8"
      class="w-[19rem] max-w-[calc(100vw-1rem)] rounded-none border-border bg-popover p-0 shadow-none"
      @open-auto-focus="handleOpenAutoFocus"
      @close-auto-focus="handleCloseAutoFocus"
    >
      <div ref="contentRef" class="lunar-panel">
        <div class="lunar-panel__toolbar">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            class="lunar-nav"
            aria-label="上个月"
            :disabled="!canGoPrev"
            @click="shiftMonth(-1)"
          >
            <ChevronLeft class="size-4" />
          </Button>

          <div class="lunar-panel__selects">
            <select
              v-model.number="selectedYear"
              class="lunar-panel__select"
              aria-label="选择农历年份"
            >
              <option v-for="year in yearOptions" :key="year" :value="year">
                {{ year }}年
              </option>
            </select>
            <select
              v-model="selectedMonthKey"
              class="lunar-panel__select lunar-panel__select--month"
              aria-label="选择农历月份"
            >
              <option
                v-for="option in currentMonthOptions"
                :key="option.key"
                :value="option.key"
              >
                {{ option.label }}
              </option>
            </select>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            class="lunar-nav"
            aria-label="下个月"
            :disabled="!canGoNext"
            @click="shiftMonth(1)"
          >
            <ChevronRight class="size-4" />
          </Button>
        </div>

        <div class="lunar-panel__summary">
          <span> {{ viewYearInfo?.yearGanZhi }}年 · {{ viewYearInfo?.zodiac }}年 </span>
          <span>
            {{ viewIsLeap ? "闰" : "" }}{{ LUNAR_MONTH_NAMES[viewMonth] }} ·
            {{ currentMonthDays }}天
          </span>
        </div>

        <table
          class="lunar-grid"
          role="grid"
          :aria-label="`${viewYear}年${viewIsLeap ? '闰' : ''}${LUNAR_MONTH_NAMES[viewMonth]}农历日历`"
        >
          <thead>
            <tr>
              <th v-for="weekday in WEEKDAY_SHORT" :key="weekday" scope="col">
                {{ weekday }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="weekIndex in calendarMonth.weekCount" :key="weekIndex">
              <td
                v-for="(cell, cellIndex) in calendarMonth.cells.slice(
                  (weekIndex - 1) * 7,
                  weekIndex * 7,
                )"
                :key="`${weekIndex}-${cellIndex}`"
              >
                <button
                  v-if="cell"
                  type="button"
                  class="lunar-day"
                  :class="{
                    'lunar-day--today': isToday(cell),
                    'lunar-day--selected': isSelected(cell),
                  }"
                  :data-lunar-day="cell.day"
                  :tabindex="cell.day === focusedDay ? 0 : -1"
                  :aria-label="dayAriaLabel(cell)"
                  :aria-pressed="isSelected(cell)"
                  :aria-current="isToday(cell) ? 'date' : undefined"
                  @focus="focusedDay = cell.day"
                  @click="selectDate(cell)"
                  @keydown="onDayKeydown"
                >
                  <span class="lunar-day__name">{{ cell.name }}</span>
                  <span class="lunar-day__solar">{{ cell.solarDay }}</span>
                </button>
                <span v-else class="lunar-day-spacer" aria-hidden="true" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </PopoverContent>
  </Popover>
</template>

<style scoped>
.lunar-trigger {
  display: flex;
  width: 100%;
  height: 2.5rem;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  border: 1px solid var(--input);
  border-radius: 0.5rem;
  background: transparent;
  padding: 0 0.7rem;
  color: var(--foreground);
  font: inherit;
  font-size: 0.875rem;
  outline: none;
  box-shadow: none;
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease;
}

.lunar-trigger:hover {
  border-color: color-mix(in srgb, var(--ring) 45%, var(--border));
}

.lunar-trigger[data-state="open"],
.lunar-trigger:focus-visible {
  outline: none;
  border-color: var(--ring);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 32%, transparent);
}

.lunar-trigger__value {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
}

.lunar-trigger__date {
  overflow: hidden;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lunar-panel {
  padding: 0.75rem;
}

.lunar-panel__toolbar {
  display: grid;
  grid-template-columns: 2rem minmax(0, 1fr) 2rem;
  align-items: center;
  gap: 0.45rem;
}

.lunar-panel__selects {
  display: flex;
  justify-content: center;
  gap: 0.4rem;
}

.lunar-panel__select {
  height: 2rem;
  min-width: 0;
  border: 1px solid var(--input);
  border-radius: 0.5rem;
  background: transparent;
  padding: 0 0.55rem;
  color: var(--foreground);
  font: inherit;
  font-size: 0.78rem;
  font-weight: 650;
  outline: none;
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease;
}

.lunar-panel__select--month {
  min-width: 4.6rem;
}

.lunar-panel__select:focus-visible,
.lunar-nav:focus-visible {
  outline: none;
  border-color: var(--ring);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ring) 32%, transparent);
}

.lunar-panel__summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 0.55rem;
  padding: 0 0.15rem;
  color: var(--muted-foreground);
  font-size: 0.68rem;
  line-height: 1.4;
}

.lunar-grid {
  width: 100%;
  margin-top: 0.3rem;
  border-collapse: collapse;
  table-layout: fixed;
}

.lunar-grid th {
  padding: 0.35rem 0;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.66rem;
  font-weight: 600;
}

.lunar-grid td {
  padding: 1px;
  text-align: center;
}

.lunar-day {
  display: flex;
  width: 100%;
  height: 2.25rem;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.05rem;
  border: 1px solid transparent;
  border-radius: 0.4rem;
  background: transparent;
  color: var(--foreground);
  outline: none;
  transition:
    background-color 120ms ease,
    border-color 120ms ease,
    color 120ms ease;
}

.lunar-day:hover:not(.lunar-day--selected) {
  border-color: var(--border);
  background: var(--muted);
}

.lunar-day:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: -2px;
}

.lunar-day__name {
  font-size: 0.68rem;
  font-weight: 650;
  line-height: 1.15;
}

.lunar-day__solar {
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.56rem;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.lunar-day--today {
  border-color: color-mix(in srgb, var(--brand-violet) 58%, var(--border));
}

.lunar-day--today .lunar-day__name {
  color: var(--primary);
}

.lunar-day--selected {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--primary-foreground);
}

.lunar-day--selected .lunar-day__name,
.lunar-day--selected .lunar-day__solar {
  color: var(--primary-foreground);
}

.lunar-day--selected .lunar-day__solar {
  opacity: 0.72;
}

.lunar-day-spacer {
  display: block;
  height: 2.25rem;
}
@media (max-width: 360px) {
  .lunar-trigger__icon {
    display: none;
  }
}
</style>
