<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { X } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { useCookieConsent } from "@/composables/useCookieConsent";

const {
  open,
  statistics,
  statisticsAll,
  statisticsPartial,
  setStatisticsAll,
  needsPrompt,
  acceptAll,
  acceptNecessary,
  confirm,
} = useCookieConsent();

const dialogEl = ref<HTMLDialogElement | null>(null);

function openNativeDialog() {
  const dialog = dialogEl.value;
  if (!dialog || dialog.open) return;
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function closeNativeDialog() {
  const dialog = dialogEl.value;
  if (!dialog?.open) return;
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
}

function closeDialog() {
  open.value = false;
}

function onNativeClose() {
  if (open.value) open.value = false;
}

function onStatisticsParentChange(event: Event) {
  setStatisticsAll((event.target as HTMLInputElement).checked);
}

watch(open, (isOpen) => {
  if (isOpen) openNativeDialog();
  else closeNativeDialog();
});

onMounted(() => {
  // 首次访问（无 cookie_consent）时弹出
  if (needsPrompt) {
    open.value = true;
    openNativeDialog();
  } else if (open.value) {
    openNativeDialog();
  }
});

onBeforeUnmount(closeNativeDialog);
</script>

<template>
  <!-- Cookie 选择弹窗：首次进入（无 cookie_consent）时出现 -->
  <dialog
    ref="dialogEl"
    class="cookie-dialog"
    aria-labelledby="cookie-dialog-title"
    aria-describedby="cookie-dialog-description"
    @close="onNativeClose"
  >
    <div class="relative">
      <h2
        id="cookie-dialog-title"
        class="text-lg leading-none font-semibold tracking-tight"
      >
        Cookie 设置
      </h2>
      <p
        id="cookie-dialog-description"
        class="mt-2 pr-8 text-sm leading-relaxed text-muted-foreground"
      >
        我们使用 Cookies 来保障网站正常运行，并优化您的浏览体验。
      </p>
      <Button
        type="button"
        variant="outline"
        size="icon-xs"
        class="absolute top-0 right-0 p-0.5"
        aria-label="关闭"
        @click="closeDialog"
      >
        <X class="size-3.5" aria-hidden="true" />
      </Button>
    </div>

    <div class="flex flex-col gap-3">
      <!-- 必要 Cookies：父级始终勾选不可取消，子项同步开启 -->
      <div class="rounded-lg border border-border bg-card p-3">
        <label class="flex min-h-6 cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            class="cookie-checkbox"
            checked
            disabled
            aria-label="必要 Cookies"
          />
          <span class="flex flex-col gap-0.5">
            <span class="text-sm font-medium">必要 Cookies</span>
            <span class="text-xs text-muted-foreground">维持网站运行的 Cookies</span>
          </span>
        </label>
        <div class="mt-2 flex flex-col gap-2 pl-7">
          <label class="flex min-h-6 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              class="cookie-checkbox"
              checked
              disabled
              aria-label="状态记录"
            />
            <span class="text-sm">状态记录</span>
          </label>
        </div>
      </div>

      <!-- 统计 Cookies：子项（Umami / Clarity）各自独立选择 -->
      <div class="rounded-lg border border-border bg-card p-3">
        <label class="flex min-h-6 cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            class="cookie-checkbox"
            :checked="statisticsAll"
            :indeterminate.prop="statisticsPartial"
            :aria-checked="statisticsPartial ? 'mixed' : statisticsAll ? 'true' : 'false'"
            aria-label="统计 Cookies"
            @change="onStatisticsParentChange"
          />
          <span class="flex flex-col gap-0.5">
            <span class="text-sm font-medium">统计 Cookies</span>
            <span class="text-xs text-muted-foreground">优化用户体验的 Cookies</span>
          </span>
        </label>
        <div class="mt-2 flex flex-col gap-2 pl-7">
          <label class="flex min-h-6 cursor-pointer items-center gap-3">
            <input
              v-model="statistics.umami"
              type="checkbox"
              class="cookie-checkbox"
              aria-label="自建 Umami"
            />
            <span class="text-sm">自建 Umami</span>
          </label>
          <label class="flex min-h-6 cursor-pointer items-center gap-3">
            <input
              v-model="statistics.clarity"
              type="checkbox"
              class="cookie-checkbox"
              aria-label="Microsoft Clarity"
            />
            <span class="text-sm">Microsoft Clarity</span>
          </label>
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <Button type="button" class="w-full" @click="acceptAll">接受所有 Cookies</Button>
      <Button type="button" variant="secondary" class="w-full" @click="acceptNecessary">
        接受必要 Cookies
      </Button>
      <Button type="button" variant="outline" class="w-full" @click="confirm"
        >确认</Button
      >
    </div>
  </dialog>
</template>

<style scoped>
.cookie-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(24rem, calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: 0;
  background: var(--popover);
  padding: 1.5rem;
  color: var(--popover-foreground);
  box-shadow: none;
}

.cookie-dialog[open] {
  display: grid;
  gap: 1rem;
}

.cookie-dialog::backdrop {
  background: rgb(0 0 0 / 0.6);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
}

.cookie-checkbox {
  width: 1rem;
  height: 1rem;
  flex: none;
  margin: 0.125rem 0 0;
  accent-color: var(--primary);
  cursor: pointer;
}

.cookie-checkbox:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
</style>
