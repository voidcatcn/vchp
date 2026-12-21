<script setup lang="ts">
import { computed, nextTick, ref, watch, type HTMLAttributes } from "vue";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DateParts {
  year: number;
  month: number;
  day: number;
}

interface CalendarCell extends DateParts {
  key: string;
  weekday: number;
  inCurrentMonth: boolean;
  disabled: boolean;
}

const props = defineProps<{
  id?: string;
  modelValue: string;
  min: string;
  max: string;
  label: string;
  class?: HTMLAttributes["class"];
}>();

const emit = defineEmits<{ "update:modelValue": [value: string] }>();

const DAY_MS = 86_400_000;
const WEEKDAY_SHORT = ["一", "二", "三", "四", "五", "六", "日"];
const WEEKDAY_LONG = [
  "星期日",
  "星期一",
  "星期二",
  "星期三",
  "星期四",
  "星期五",
  "星期六",
];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function formatDateKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`;
}

function parseDateKey(value: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function localTodayKey(): string {
  const now = new Date();
  return formatDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

const minParts = computed(
  () => parseDateKey(props.min) ?? { year: 1900, month: 1, day: 1 },
);
const maxParts = computed(
  () => parseDateKey(props.max) ?? { year: 2101, month: 12, day: 31 },
);
const todayKey = localTodayKey();
const initialParts =
  parseDateKey(props.modelValue) ?? parseDateKey(todayKey) ?? minParts.value;

const open = ref(false);
const viewYear = ref(clamp(initialParts.year, minParts.value.year, maxParts.value.year));
const viewMonth = ref(initialParts.month);
const focusedKey = ref(
  props.modelValue ||
    formatDateKey(initialParts.year, initialParts.month, initialParts.day),
);
const contentRef = ref<HTMLDivElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);

const selectedParts = computed(() => parseDateKey(props.modelValue));
const displayValue = computed(() => {
  const parts = selectedParts.value;
  return parts ? `${parts.year}年${parts.month}月${parts.day}日` : "选择日期";
});

const yearOptions = computed(() => {
  const start = minParts.value.year;
  const end = maxParts.value.year;
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
});

function isDisabled(year: number, month: number, day: number): boolean {
  const key = formatDateKey(year, month, day);
  return key < props.min || key > props.max;
}

function sameMonth(date: DateParts, year: number, month: number): boolean {
  return date.year === year && date.month === month;
}

function firstFocusableKey(year: number, month: number): string {
  const selected = selectedParts.value;
  if (selected && sameMonth(selected, year, month)) return props.modelValue;

  const today = parseDateKey(todayKey);
  if (
    today &&
    sameMonth(today, year, month) &&
    !isDisabled(today.year, today.month, today.day)
  ) {
    return todayKey;
  }

  for (let day = 1; day <= daysInMonth(year, month); day += 1) {
    if (!isDisabled(year, month, day)) return formatDateKey(year, month, day);
  }
  return formatDateKey(year, month, 1);
}

function clampView(year: number, month: number): DateParts {
  const nextYear = clamp(year, minParts.value.year, maxParts.value.year);
  let nextMonth = clamp(month, 1, 12);

  if (nextYear === minParts.value.year && nextMonth < minParts.value.month) {
    nextMonth = minParts.value.month;
  }
  if (nextYear === maxParts.value.year && nextMonth > maxParts.value.month) {
    nextMonth = maxParts.value.month;
  }

  return { year: nextYear, month: nextMonth, day: 1 };
}

function setView(year: number, month: number) {
  const next = clampView(year, month);
  const changed = next.year !== viewYear.value || next.month !== viewMonth.value;
  viewYear.value = next.year;
  viewMonth.value = next.month;
  if (changed) focusedKey.value = firstFocusableKey(next.year, next.month);
}

function syncViewFromValue() {
  const target = selectedParts.value ?? parseDateKey(todayKey) ?? minParts.value;
  setView(target.year, target.month);
  focusedKey.value = firstFocusableKey(viewYear.value, viewMonth.value);
}

const selectedYear = computed({
  get: () => viewYear.value,
  set: (year: number) => setView(Number(year), viewMonth.value),
});

const selectedMonth = computed({
  get: () => viewMonth.value,
  set: (month: number) => setView(viewYear.value, Number(month)),
});

const canGoPrev = computed(
  () =>
    viewYear.value > minParts.value.year ||
    (viewYear.value === minParts.value.year && viewMonth.value > minParts.value.month),
);

const canGoNext = computed(
  () =>
    viewYear.value < maxParts.value.year ||
    (viewYear.value === maxParts.value.year && viewMonth.value < maxParts.value.month),
);

function shiftMonth(delta: number) {
  setView(viewYear.value, viewMonth.value + delta);
}

function selectDate(cell: CalendarCell) {
  if (cell.disabled) return;
  emit("update:modelValue", cell.key);
  open.value = false;
}

function dayAriaLabel(cell: CalendarCell): string {
  return `${cell.year}年${cell.month}月${cell.day}日 ${WEEKDAY_LONG[cell.weekday]}`;
}

function focusDateKey(key: string) {
  void nextTick(() => {
    const target = contentRef.value?.querySelector<HTMLButtonElement>(
      `[data-date-key="${key}"]`,
    );
    if (target) {
      target.focus();
      return;
    }
    requestAnimationFrame(() => {
      contentRef.value
        ?.querySelector<HTMLButtonElement>(`[data-date-key="${key}"]`)
        ?.focus();
    });
  });
}

function handleOpenAutoFocus(event: Event) {
  event.preventDefault();
  syncViewFromValue();
  focusDateKey(focusedKey.value);
}

function handleCloseAutoFocus(event: Event) {
  event.preventDefault();
  triggerRef.value?.focus();
}

function moveFocusByDays(delta: number) {
  const current = parseDateKey(focusedKey.value) ?? selectedParts.value ?? minParts.value;
  const targetDate = new Date(
    Date.UTC(current.year, current.month - 1, current.day + delta),
  );
  let nextKey = formatDateKey(
    targetDate.getUTCFullYear(),
    targetDate.getUTCMonth() + 1,
    targetDate.getUTCDate(),
  );
  if (nextKey < props.min) nextKey = props.min;
  if (nextKey > props.max) nextKey = props.max;

  const nextParts = parseDateKey(nextKey);
  if (!nextParts) return;
  setView(nextParts.year, nextParts.month);
  focusedKey.value = nextKey;
  focusDateKey(nextKey);
}

function moveFocusByMonths(delta: number) {
  const current = parseDateKey(focusedKey.value) ?? selectedParts.value ?? minParts.value;
  const targetMonth = new Date(Date.UTC(current.year, current.month - 1 + delta, 1));
  const next = clampView(targetMonth.getUTCFullYear(), targetMonth.getUTCMonth() + 1);
  const day = Math.min(current.day, daysInMonth(next.year, next.month));
  let nextKey = formatDateKey(next.year, next.month, day);
  if (nextKey < props.min) nextKey = props.min;
  if (nextKey > props.max) nextKey = props.max;
  const nextParts = parseDateKey(nextKey);
  if (!nextParts) return;
  setView(nextParts.year, nextParts.month);
  focusedKey.value = nextKey;
  focusDateKey(nextKey);
}

function moveFocusToWeekEdge(end: boolean) {
  const current = parseDateKey(focusedKey.value) ?? selectedParts.value ?? minParts.value;
  const weekday = new Date(
    Date.UTC(current.year, current.month - 1, current.day),
  ).getUTCDay();
  const mondayOffset = (weekday + 6) % 7;
  moveFocusByDays(end ? 6 - mondayOffset : -mondayOffset);
}

function onDayKeydown(event: KeyboardEvent) {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveFocusByDays(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    moveFocusByDays(1);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    moveFocusByDays(-7);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    moveFocusByDays(7);
  } else if (event.key === "Home") {
    event.preventDefault();
    moveFocusToWeekEdge(false);
  } else if (event.key === "End") {
    event.preventDefault();
    moveFocusToWeekEdge(true);
  } else if (event.key === "PageUp") {
    event.preventDefault();
    moveFocusByMonths(-1);
  } else if (event.key === "PageDown") {
    event.preventDefault();
    moveFocusByMonths(1);
  }
}

const calendarCells = computed<CalendarCell[]>(() => {
  const year = viewYear.value;
  const month = viewMonth.value;
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const mondayOffset = (firstWeekday + 6) % 7;
  const gridStart = Date.UTC(year, month - 1, 1 - mondayOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart + index * DAY_MS);
    const cellYear = date.getUTCFullYear();
    const cellMonth = date.getUTCMonth() + 1;
    const cellDay = date.getUTCDate();
    return {
      year: cellYear,
      month: cellMonth,
      day: cellDay,
      key: formatDateKey(cellYear, cellMonth, cellDay),
      weekday: date.getUTCDay(),
      inCurrentMonth: cellYear === year && cellMonth === month,
      disabled: isDisabled(cellYear, cellMonth, cellDay),
    };
  });
});

watch(selectedParts, (parts) => {
  if (!parts) return;
  focusedKey.value = props.modelValue;
  if (open.value) setView(parts.year, parts.month);
});
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <button
        :id="props.id"
        ref="triggerRef"
        type="button"
        :aria-label="props.label"
        :class="cn('calendar-trigger', props.class)"
      >
        <span class="calendar-trigger__value">
          <CalendarDays class="size-4 shrink-0 text-primary" />
          <span class="calendar-trigger__date">{{ displayValue }}</span>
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
      class="w-[18.5rem] max-w-[calc(100vw-1rem)] rounded-none border-border bg-popover p-0 shadow-none"
      @open-auto-focus="handleOpenAutoFocus"
      @close-auto-focus="handleCloseAutoFocus"
    >
      <div ref="contentRef" class="calendar-panel">
        <div class="calendar-panel__toolbar">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            class="calendar-nav"
            aria-label="上个月"
            :disabled="!canGoPrev"
            @click="shiftMonth(-1)"
          >
            <ChevronLeft class="size-4" />
          </Button>

          <div class="calendar-panel__selects">
            <select
              v-model.number="selectedYear"
              class="calendar-panel__select"
              aria-label="选择年份"
            >
              <option v-for="year in yearOptions" :key="year" :value="year">
                {{ year }}年
              </option>
            </select>
            <select
              v-model.number="selectedMonth"
              class="calendar-panel__select"
              aria-label="选择月份"
            >
              <option v-for="month in 12" :key="month" :value="month">
                {{ month }}月
              </option>
            </select>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            class="calendar-nav"
            aria-label="下个月"
            :disabled="!canGoNext"
            @click="shiftMonth(1)"
          >
            <ChevronRight class="size-4" />
          </Button>
        </div>

        <table
          class="calendar-grid"
          role="grid"
          :aria-label="`${viewYear}年${viewMonth}月日历`"
        >
          <thead>
            <tr>
              <th v-for="weekday in WEEKDAY_SHORT" :key="weekday" scope="col">
                {{ weekday }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="weekIndex in 6" :key="weekIndex">
              <td
                v-for="cell in calendarCells.slice((weekIndex - 1) * 7, weekIndex * 7)"
                :key="cell.key"
              >
                <button
                  type="button"
                  class="calendar-day"
                  :class="{
                    'calendar-day--outside': !cell.inCurrentMonth,
                    'calendar-day--today': cell.key === todayKey,
                    'calendar-day--selected': cell.key === props.modelValue,
                  }"
                  :data-date-key="cell.key"
                  :disabled="cell.disabled"
                  :tabindex="cell.key === focusedKey ? 0 : -1"
                  :aria-label="dayAriaLabel(cell)"
                  :aria-pressed="cell.key === props.modelValue"
                  :aria-current="cell.key === todayKey ? 'date' : undefined"
                  @focus="focusedKey = cell.key"
                  @click="selectDate(cell)"
                  @keydown="onDayKeydown"
                >
                  {{ cell.day }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </PopoverContent>
  </Popover>
</template>

<style scoped>
.calendar-trigger {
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

.calendar-trigger:hover {
  border-color: color-mix(in srgb, var(--ring) 45%, var(--border));
}

.calendar-trigger[data-state="open"],
.calendar-trigger:focus-visible {
  outline: none;
  border-color: var(--ring);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 32%, transparent);
}

.calendar-trigger__value {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
}

.calendar-trigger__date {
  overflow: hidden;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calendar-panel {
  padding: 0.75rem;
}

.calendar-panel__toolbar {
  display: grid;
  grid-template-columns: 2rem minmax(0, 1fr) 2rem;
  align-items: center;
  gap: 0.45rem;
}

.calendar-panel__selects {
  display: flex;
  justify-content: center;
  gap: 0.4rem;
}

.calendar-panel__select {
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

.calendar-panel__select:focus-visible,
.calendar-nav:focus-visible {
  outline: none;
  border-color: var(--ring);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ring) 32%, transparent);
}

.calendar-grid {
  width: 100%;
  margin-top: 0.65rem;
  border-collapse: collapse;
  table-layout: fixed;
}

.calendar-grid th {
  padding: 0.35rem 0;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.66rem;
  font-weight: 600;
}

.calendar-grid td {
  padding: 2px;
  text-align: center;
}

.calendar-day {
  display: grid;
  width: 100%;
  height: 2.1rem;
  place-items: center;
  border: 1px solid transparent;
  border-radius: 0.4rem;
  background: transparent;
  color: var(--foreground);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  outline: none;
  transition:
    background-color 120ms ease,
    border-color 120ms ease,
    color 120ms ease;
}

.calendar-day:hover:not(:disabled):not(.calendar-day--selected) {
  border-color: var(--border);
  background: var(--muted);
}

.calendar-day:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: -2px;
}

.calendar-day--outside {
  color: var(--muted-foreground);
  opacity: 0.52;
}

.calendar-day--today {
  border-color: color-mix(in srgb, var(--brand-cat) 62%, var(--border));
  color: var(--primary);
  font-weight: 700;
}

.calendar-day--selected {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--primary-foreground);
  font-weight: 700;
  opacity: 1;
}

.calendar-day:disabled {
  cursor: not-allowed;
  opacity: 0.24;
}
</style>
