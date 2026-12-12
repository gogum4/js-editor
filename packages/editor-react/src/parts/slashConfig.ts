import type { Editor } from "@tiptap/core";

import type { SlashHandlers, SlashItem } from "@gogum4/editor-core";

/** `/` 메뉴 확장이 가진 항목과 앱의 동작. 막대·블록 메뉴는 슬래시 메뉴와 **같은 항목·같은 동작**을 쓴다(앱이 더한 항목도 그대로 보인다). */
export function slashConfig(editor: Editor): { items: readonly SlashItem[]; handlers: SlashHandlers } | null {
  const extension = editor.extensionManager.extensions.find((candidate) => candidate.name === "slashCommand");
  const options = extension?.options as { items?: readonly SlashItem[]; handlers?: SlashHandlers } | undefined;
  return options?.items ? { items: options.items, handlers: options.handlers ?? {} } : null;
}
