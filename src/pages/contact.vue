<script setup lang="ts">
import { Input } from "@/components/ui/input";
import type { Component } from "vue";
import { h, ref } from "vue";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Mail,
  Send,
  Loader2,
  MessageCircle,
  MessageSquare,
  Check,
  Play,
  Camera,
  Rss,
  Tv,
  UnlockKeyhole,
  Info,
  Phone,
  AtSign,
  Link,
  Globe,
  QrCode,
} from "@lucide/vue";
import { copyTextToClipboard } from "@/lib/browser";
import { contactSecret, decryptAllContacts } from "@/lib/contact-crypto";
import { siteConfig } from "virtual:site-config";
import { useSeo } from "@/composables/useSeo";
import VoidPageShell from "@/components/void/VoidPageShell.vue";
import VoidPageHeader from "@/components/void/VoidPageHeader.vue";
import VoidPanel from "@/components/void/VoidPanel.vue";
import ShimmerButton from "@/components/inspira/ShimmerButton.vue";

useSeo({
  title: "联系",
  description: `想和 ${siteConfig.name} 说点什么？通过 GitHub 或解密后的邮箱/微信联系。`,
  path: "/contact",
});

// lucide 已移除品牌图标，GitHub 用内联 SVG 保留品牌识别度
const GithubIcon: Component = {
  name: "GithubIcon",
  render() {
    return h(
      "svg",
      {
        viewBox: "0 0 24 24",
        fill: "currentColor",
        class: "size-5",
        "aria-hidden": "true",
      },
      [
        h("path", {
          d: "M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.73 1.27 3.4.97.11-.76.41-1.27.74-1.56-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.41-5.25 5.69.42.36.79 1.07.79 2.16 0 1.56-.01 2.82-.01 3.2 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z",
        }),
      ],
    );
  },
};

/**
 * 图标注册表：contact.toml 的 icon 字段（lucide 图标名）→ 组件。
 * github 为内联品牌 SVG；未知名称回退 link。
 */
const ICON_MAP: Record<string, Component> = {
  mail: Mail,
  "message-circle": MessageCircle,
  "message-square": MessageSquare,
  phone: Phone,
  "at-sign": AtSign,
  send: Send,
  link: Link,
  globe: Globe,
  "qr-code": QrCode,
  github: GithubIcon,
  tv: Tv,
  camera: Camera,
  rss: Rss,
  play: Play,
};

// 非加密联系（config/contact.toml）：url=跳转卡片 / value=复制卡片
const publicContacts = contactSecret.public.map((item) => ({
  label: item.label,
  value: item.value,
  url: item.url,
  icon: ICON_MAP[item.icon] ?? Link,
}));

/** 跳转型公开联系（点击导航） */
const linkContacts = publicContacts.filter(
  (item): item is typeof item & { url: string } => item.url !== undefined,
);

/** 复制型公开联系（点击复制明文；带 url 的项由跳转卡渲染，不重复） */
const copyContacts = publicContacts.filter(
  (item): item is typeof item & { value: string } =>
    item.value !== undefined && item.url === undefined,
);

// 验证后查看的联系（config/contact.toml）：验证答案后展示/复制
const secretContacts = contactSecret.secrets.map((item) => ({
  name: item.name,
  label: item.label,
  icon: ICON_MAP[item.icon] ?? Link,
}));

// 解密状态：locked 未验证 / revealed 已解密显示
type RevealState = "locked" | "revealed";
const revealState = ref<RevealState>("locked");
const revealed = ref<Record<string, string>>({});
const errorMessage = ref("");
const userInput = ref("");
const dialogOpen = ref(false);
const decrypting = ref(false);
// 记录点击触发的是哪个卡片，仅用于无障碍标签
const triggerLabel = ref("");

// 复制反馈：记录最近一次复制的卡片 key，用于显示"已复制"
const copiedKey = ref("");
let copyTimer: ReturnType<typeof setTimeout> | undefined;

async function copyText(key: string, text: string) {
  if (!(await copyTextToClipboard(text))) return;
  copiedKey.value = key;
  clearTimeout(copyTimer);
  // 1.5s 后恢复，避免反馈常驻
  copyTimer = setTimeout(() => {
    copiedKey.value = "";
  }, 1500);
}

function openDialog(label: string) {
  triggerLabel.value = label;
  dialogOpen.value = true;
}

async function handleVerify() {
  const answer = userInput.value.trim();
  if (!answer) return;
  decrypting.value = true;
  errorMessage.value = "";
  try {
    // 一次验证通过，解开全部验证后查看的联系方式
    const result = await decryptAllContacts(answer);
    revealed.value = result;
    revealState.value = "revealed";
    dialogOpen.value = false;
  } catch {
    errorMessage.value = "答案不对哦，再想想喵～";
  } finally {
    decrypting.value = false;
  }
}

function resetDialog() {
  userInput.value = "";
  errorMessage.value = "";
}
</script>

<template>
  <VoidPageShell width="narrow">
    <VoidPageHeader
      title="联系"
      :description="`想和 ${siteConfig.name} 说点什么？选个方式吧喵～`"
      :icon="Mail"
    />

    <div class="contact-toolbar">
      <!-- 操作提示：公开联系点击直接复制/跳转，受保护联系验证后复制 -->
      <Alert class="w-full">
        <Info class="size-4" />
        <AlertDescription>
          公开联系点击直接复制或跳转；受保护联系需要先通过验证，再点击复制喵～
        </AlertDescription>
      </Alert>

      <!-- 解锁按钮：一次性验证解开全部受保护联系 -->
      <ShimmerButton
        v-if="revealState === 'locked' && secretContacts.length > 0"
        class="w-full !text-[var(--primary-foreground)]"
        border-radius="0"
        background="var(--primary)"
        shimmer-color="rgba(255,255,255,.72)"
        @click="openDialog('全部')"
      >
        <span class="inline-flex items-center gap-2">
          <UnlockKeyhole class="size-4" />
          解密所有
        </span>
      </ShimmerButton>
    </div>

    <!-- 联系方式卡片：加密与公开项共用同一网格，保证单列设备上的间距一致 -->
    <div data-testid="contact-card-grid" class="grid w-full gap-3 sm:grid-cols-2">
      <VoidPanel
        v-for="item in secretContacts"
        :key="item.name"
        tone="cat"
        interactive
        :padded="false"
        class="min-h-36"
      >
        <button
          data-contact-card
          type="button"
          class="contact-card"
          @click="
            revealState === 'locked'
              ? openDialog(item.label)
              : copyText(item.name, revealed[item.name])
          "
        >
          <div class="flex w-full items-center justify-between">
            <span class="contact-card__icon">
              <component :is="item.icon" class="size-5" />
            </span>
            <Check v-if="copiedKey === item.name" class="size-4 text-emerald-400" />
          </div>
          <span class="text-xs font-medium tracking-wide text-muted-foreground">
            {{ item.label }}
          </span>
          <span v-if="revealState === 'locked'" class="text-sm font-semibold">
            点击查看
          </span>
          <span
            v-else-if="copiedKey === item.name"
            class="text-sm font-semibold text-emerald-400"
          >
            已复制
          </span>
          <span v-else class="break-all text-sm font-semibold">
            {{ revealed[item.name] }}
          </span>
        </button>
      </VoidPanel>

      <!-- 公开联系方式卡片：url=点击跳转外链 / value=点击复制明文 -->
      <VoidPanel
        v-for="item in linkContacts"
        :key="item.label"
        tone="violet"
        interactive
        :padded="false"
        :class="['min-h-36', linkContacts.length === 1 ? 'sm:col-span-2' : '']"
      >
        <a
          :href="item.url"
          data-contact-card
          target="_blank"
          rel="noopener noreferrer"
          class="contact-card"
        >
          <div class="flex w-full items-center justify-between">
            <span class="contact-card__icon">
              <component :is="item.icon" class="size-5" />
            </span>
          </div>
          <span class="text-xs font-medium tracking-wide text-muted-foreground">
            {{ item.label }}
          </span>
          <span class="text-sm font-semibold">{{ item.value }}</span>
        </a>
      </VoidPanel>

      <VoidPanel
        v-for="item in copyContacts"
        :key="item.label"
        tone="neutral"
        interactive
        :padded="false"
        class="min-h-36"
      >
        <button
          data-contact-card
          type="button"
          class="contact-card"
          @click="copyText(item.label, item.value)"
        >
          <div class="flex w-full items-center justify-between">
            <span class="contact-card__icon">
              <component :is="item.icon" class="size-5" />
            </span>
            <Check v-if="copiedKey === item.label" class="size-4 text-emerald-400" />
          </div>
          <span class="text-xs font-medium tracking-wide text-muted-foreground">
            {{ item.label }}
          </span>
          <span
            v-if="copiedKey === item.label"
            class="text-sm font-semibold text-emerald-400"
          >
            已复制
          </span>
          <span v-else class="break-all text-sm font-semibold">
            {{ item.value }}
          </span>
        </button>
      </VoidPanel>
    </div>

    <!-- 解密成功后的快捷操作：存在 email 项时提供 mailto 入口 -->
    <Button
      v-if="revealState === 'revealed' && revealed.email"
      as="a"
      :href="`mailto:${revealed.email}`"
      size="lg"
      variant="outline"
      class="w-fit border-[color-mix(in_srgb,var(--brand-cat)_38%,var(--border))] bg-card/70 text-card-foreground hover:bg-card"
    >
      <Send class="size-4" />
      发封邮件
    </Button>

    <!-- 验证对话框（受保护联系共用） -->
    <Dialog v-model:open="dialogOpen" @update:open="(o) => !o && resetDialog()">
      <DialogContent>
        <div class="flex flex-col gap-1.5 text-center">
          <DialogTitle>人机验证</DialogTitle>
          <DialogDescription>
            为了防止机器人扫描，请回答下面的问题喵～
          </DialogDescription>
        </div>
        <form class="flex flex-col gap-4" @submit.prevent="handleVerify">
          <div class="flex flex-col gap-2">
            <label class="text-center text-lg font-medium">
              {{ contactSecret.question }}
            </label>
            <Input
              v-model="userInput"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              autofocus
              placeholder="请输入数字答案"
              class="h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-center text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p v-if="errorMessage" class="text-center text-sm text-destructive">
              {{ errorMessage }}
            </p>
          </div>
          <Button type="submit" :disabled="decrypting" class="w-full">
            <Loader2 v-if="decrypting" class="size-4 animate-spin" />
            <Send v-else class="size-4" />
            {{ decrypting ? "解密中…" : "提交" }}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  </VoidPageShell>
</template>

<style scoped>
.contact-toolbar {
  display: grid;
  width: min(100%, 32rem);
  gap: 0.85rem;
  margin-inline: auto;
}

.contact-card {
  display: flex;
  min-height: 9rem;
  width: 100%;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 1.15rem;
  text-align: left;
}

.contact-card__icon {
  display: grid;
  place-items: center;
  width: 2.35rem;
  height: 2.35rem;
  border: 1px solid color-mix(in srgb, var(--brand-cat) 24%, var(--border));
  border-radius: 0;
  background: color-mix(in srgb, var(--brand-cat) 9%, transparent);
  color: var(--brand-cat);
}

@media (max-width: 640px) {
  .contact-toolbar {
    width: 100%;
  }
}
</style>
