import { ReactRenderer } from "@tiptap/react";

import type { BlockActionsMenu, BlockActionsRender, BlockActionsRequest } from "@gogum4/editor-core";
import { BlockActionMenu, type BlockActionsOptions } from "./BlockActionMenu";

/**
 * 블록 핸들의 동작 메뉴를 React로 그리는 공장. `createCoreExtensions({ menus: { blockActions } })`로 주입한다.
 * 소비자가 메뉴에 동작을 더하려면(예: 블록 링크 복사) `createBlockActionsRender({ extraActions })`로 만든 것을 `menus.blockActions`에 넘긴다.
 */
export function createBlockActionsRender(options: BlockActionsOptions = {}): BlockActionsRender {
  return (): BlockActionsMenu => {
    let renderer: ReactRenderer | null = null;
    const close = () => {
      renderer?.element.remove();
      renderer?.destroy();
      renderer = null;
    };
    return {
      open(request: BlockActionsRequest) {
        close();
        const { editor, pos, anchor, onClose } = request;
        const handleClose = () => {
          close();
          onClose();
        };
        renderer = new ReactRenderer(BlockActionMenu, {
          editor,
          props: { editor, pos, anchor, extra: options.extraActions?.({ editor, pos }) ?? [], onClose: handleClose },
        });
        document.body.appendChild(renderer.element as HTMLElement);
      },
      close,
    };
  };
}

/** 기본 동작 메뉴(소비자 동작 없음). */
export const blockActionsRender: BlockActionsRender = createBlockActionsRender();
