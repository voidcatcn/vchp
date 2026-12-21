<script setup lang="ts">
import { computed } from "vue";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { getSolarTermsForYear, type SolarTermOccurrence } from "@/lib/solar-terms";

const props = defineProps<{
  open: boolean;
  term: SolarTermOccurrence;
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const pentadOrder = ["一", "二", "三"] as const;
const dialStyle = computed<Record<string, string>>(() => ({
  "--term-angle": `${props.term.dialAngle}deg`,
}));

/** 以“立春 → 大寒”为一个节气年，冬行的小寒 / 大寒取次年 1 月。 */
const cycleStartYear = computed(() =>
  props.term.dialIndex >= 22 ? props.term.year - 1 : props.term.year,
);

const seasonGroups = computed(() => {
  const cycleYear = cycleStartYear.value;
  const byId = new Map(
    getSolarTermsForYear(cycleYear).map((term) => [term.id, term] as const),
  );
  for (const term of getSolarTermsForYear(cycleYear + 1)) {
    if (term.id === "xiaohan" || term.id === "dahan") byId.set(term.id, term);
  }
  const pick = (ids: readonly string[]) =>
    ids.map((id) => byId.get(id)).filter((item): item is SolarTermOccurrence => !!item);

  return [
    {
      id: "spring",
      label: "春",
      terms: pick(["lichun", "yushui", "jingzhe", "chunfen", "qingming", "guyu"]),
    },
    {
      id: "summer",
      label: "夏",
      terms: pick(["lixia", "xiaoman", "mangzhong", "xiazhi", "xiaoshu", "dashu"]),
    },
    {
      id: "autumn",
      label: "秋",
      terms: pick(["liqiu", "chushu", "bailu", "qiufen", "hanlu", "shuangjiang"]),
    },
    {
      id: "winter",
      label: "冬",
      terms: pick(["lidong", "xiaoxue", "daxue", "dongzhi", "xiaohan", "dahan"]),
    },
  ];
});

function onOpenChange(value: boolean) {
  emit("update:open", value);
}
</script>

<template>
  <Dialog :open="open" @update:open="onOpenChange">
    <DialogContent class="solar-term-dialog sm:max-w-2xl">
      <div class="solar-term-sheet">
        <header class="solar-term-sheet__hero">
          <div class="solar-term-sheet__dial" :style="dialStyle" aria-hidden="true">
            <span class="solar-term-sheet__marker" />
            <span class="solar-term-sheet__season">{{ term.seasonLabel }}</span>
          </div>

          <div class="solar-term-sheet__heading">
            <p class="solar-term-sheet__eyebrow">
              {{ term.seasonLabel }}令 · {{ term.pinyin }}
            </p>
            <DialogTitle class="solar-term-sheet__title">{{ term.name }}</DialogTitle>
            <DialogDescription class="solar-term-sheet__epigraph">
              {{ term.epigraph }}
            </DialogDescription>
          </div>
        </header>

        <div class="solar-term-sheet__time">
          <span>{{ term.year }}年{{ term.month }}月{{ term.day }}日</span>
          <span aria-hidden="true">/</span>
          <span>{{ term.timeLabel }} 交节</span>
          <span class="solar-term-sheet__tz">北京时间</span>
        </div>

        <section aria-labelledby="solar-pentads-title">
          <h3 id="solar-pentads-title" class="solar-term-sheet__label">三候</h3>
          <ol class="solar-term-sheet__pentads">
            <li v-for="(pentad, index) in term.pentads" :key="pentad">
              <span>{{ pentadOrder[index] }}候</span>
              <strong>{{ pentad }}</strong>
            </li>
          </ol>
        </section>

        <section class="solar-term-sheet__ritual" aria-labelledby="solar-ritual-title">
          <h3 id="solar-ritual-title" class="solar-term-sheet__label">节气小事</h3>
          <p>{{ term.ritual }}</p>
        </section>

        <section aria-labelledby="solar-cycle-title">
          <div class="solar-term-sheet__cycle-head">
            <h3 id="solar-cycle-title" class="solar-term-sheet__label">二十四节气</h3>
            <span>立春起 · 交节按北京时间</span>
          </div>

          <div class="solar-term-sheet__seasons">
            <ol
              v-for="group in seasonGroups"
              :key="group.id"
              class="solar-term-sheet__season-row"
              :aria-label="`${group.label}季节气`"
            >
              <li class="solar-term-sheet__season-name" aria-hidden="true">
                {{ group.label }}
              </li>
              <li
                v-for="item in group.terms"
                :key="item.id"
                class="solar-term-sheet__term"
                :class="{ 'is-current': item.id === term.id }"
                :aria-current="item.id === term.id ? 'date' : undefined"
              >
                <span>{{ item.name }}</span>
                <small>{{ item.month }}.{{ String(item.day).padStart(2, "0") }}</small>
              </li>
            </ol>
          </div>
        </section>
      </div>
    </DialogContent>
  </Dialog>
</template>

<style scoped>
.solar-term-dialog {
  max-height: calc(100dvh - 2rem);
  overflow-y: auto;
  border-color: color-mix(
    in srgb,
    var(--solar-accent, var(--primary)) 38%,
    var(--border)
  );
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--solar-accent, var(--primary)) 8%, var(--popover)) 0%,
    var(--popover) 48%
  );
}

.solar-term-sheet {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.solar-term-sheet__hero {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding-right: 1.4rem;
}

.solar-term-sheet__dial {
  position: relative;
  display: grid;
  flex: none;
  width: 4.25rem;
  height: 4.25rem;
  place-items: center;
  border: 1px solid
    color-mix(in srgb, var(--solar-accent, var(--primary)) 44%, var(--border));
  border-radius: 50%;
  background:
    radial-gradient(
      circle,
      color-mix(in srgb, var(--solar-accent, var(--primary)) 12%, var(--popover)) 0 57%,
      transparent 58%
    ),
    repeating-conic-gradient(
      from -0.65deg,
      color-mix(in srgb, var(--solar-accent, var(--primary)) 56%, var(--border)) 0 1.3deg,
      transparent 1.3deg 15deg
    );
}

.solar-term-sheet__marker {
  position: absolute;
  inset: 0;
  transform: rotate(var(--term-angle));
}

.solar-term-sheet__marker::before {
  position: absolute;
  top: 0.25rem;
  left: 50%;
  width: 0.55rem;
  height: 0.55rem;
  margin-left: -0.275rem;
  border-radius: 50%;
  background: var(--solar-accent, var(--primary));
  content: "";
}

.solar-term-sheet__season {
  position: relative;
  color: var(--solar-accent, var(--primary));
  font-size: 1.15rem;
  font-weight: 850;
  line-height: 1;
}

.solar-term-sheet__heading {
  min-width: 0;
}

.solar-term-sheet__eyebrow {
  color: var(--solar-accent, var(--primary));
  font-family: var(--font-mono);
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  line-height: 1.3;
}

.solar-term-sheet__title {
  margin-top: 0.2rem;
  color: var(--foreground);
  font-size: clamp(2.15rem, 7vw, 3.2rem);
  font-weight: 850;
  letter-spacing: -0.04em;
  line-height: 0.96;
}

.solar-term-sheet__epigraph {
  margin-top: 0.35rem;
  color: var(--muted-foreground);
  font-size: 0.88rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.solar-term-sheet__time {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.55rem;
  border-top: 1px solid
    color-mix(in srgb, var(--solar-accent, var(--primary)) 24%, var(--border));
  border-bottom: 1px solid
    color-mix(in srgb, var(--solar-accent, var(--primary)) 24%, var(--border));
  padding-block: 0.6rem;
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 600;
}

.solar-term-sheet__tz {
  margin-left: auto;
  color: var(--solar-accent, var(--primary));
}

.solar-term-sheet__label {
  color: var(--solar-accent, var(--primary));
  font-family: var(--font-mono);
  font-size: 0.63rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  line-height: 1.4;
}

.solar-term-sheet__pentads {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.65rem;
  margin-top: 0.5rem;
}

.solar-term-sheet__pentads li {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.15rem;
  border-top: 1px solid
    color-mix(in srgb, var(--solar-accent, var(--primary)) 28%, var(--border));
  padding-top: 0.45rem;
}

.solar-term-sheet__pentads span {
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.58rem;
  line-height: 1.3;
}

.solar-term-sheet__pentads strong {
  color: var(--foreground);
  font-size: 0.8rem;
  font-weight: 650;
  line-height: 1.45;
  text-wrap: balance;
}

.solar-term-sheet__ritual {
  border: 1px solid
    color-mix(in srgb, var(--solar-accent, var(--primary)) 26%, var(--border));
  background: color-mix(in srgb, var(--solar-accent, var(--primary)) 7%, var(--card));
  padding: 0.75rem 0.9rem;
}

.solar-term-sheet__ritual p {
  margin-top: 0.35rem;
  color: var(--foreground);
  font-size: 0.84rem;
  line-height: 1.65;
  text-wrap: pretty;
}

.solar-term-sheet__cycle-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.55rem;
}

.solar-term-sheet__cycle-head > span {
  color: var(--muted-foreground);
  font-size: 0.62rem;
  line-height: 1.4;
}

.solar-term-sheet__seasons {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.solar-term-sheet__season-row {
  display: grid;
  grid-template-columns: 1.5rem repeat(6, minmax(0, 1fr));
  gap: 0.25rem;
  align-items: stretch;
}

.solar-term-sheet__season-name {
  display: grid;
  place-items: center;
  color: var(--solar-accent, var(--primary));
  font-size: 0.72rem;
  font-weight: 800;
}

.solar-term-sheet__term {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.05rem;
  border: 1px solid transparent;
  padding: 0.32rem 0.1rem;
  color: var(--muted-foreground);
  line-height: 1.1;
}

.solar-term-sheet__term > span {
  font-size: 0.66rem;
  font-weight: 650;
  white-space: nowrap;
}

.solar-term-sheet__term small {
  font-family: var(--font-mono);
  font-size: 0.52rem;
  opacity: 0.75;
}

.solar-term-sheet__term.is-current {
  border-color: var(--solar-accent, var(--primary));
  background: var(--solar-accent, var(--primary));
  color: var(--solar-accent-foreground, var(--primary-foreground));
}

.solar-term-sheet__term.is-current small {
  opacity: 0.82;
}

@media (max-width: 640px) {
  .solar-term-sheet__hero {
    gap: 0.75rem;
  }

  .solar-term-sheet__dial {
    width: 3.6rem;
    height: 3.6rem;
  }

  .solar-term-sheet__marker::before {
    top: 0.2rem;
    width: 0.45rem;
    height: 0.45rem;
    margin-left: -0.225rem;
  }

  .solar-term-sheet__season {
    font-size: 1rem;
  }

  .solar-term-sheet__title {
    font-size: 2.15rem;
  }

  .solar-term-sheet__pentads {
    gap: 0.45rem;
  }

  .solar-term-sheet__pentads strong {
    font-size: 0.74rem;
  }

  .solar-term-sheet__cycle-head {
    align-items: flex-start;
    flex-direction: column;
    gap: 0.2rem;
  }

  .solar-term-sheet__season-row {
    grid-template-columns: 1.25rem repeat(6, minmax(0, 1fr));
    gap: 0.18rem;
  }

  .solar-term-sheet__term {
    padding: 0.28rem 0.02rem;
  }

  .solar-term-sheet__term > span {
    font-size: 0.62rem;
  }

  .solar-term-sheet__term small {
    font-size: 0.49rem;
  }
}
</style>
