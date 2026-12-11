import type { Editor } from "@tiptap/core";

/** 확장이 더한 명령(색·약어·링크 …)은 소비자 쪽 타입에 보이지 않을 수 있어서, 이름으로 부르는 느슨한 체인으로 다룬다. */
export type LooseChain = { [command: string]: (...args: unknown[]) => LooseChain } & { run: () => boolean };

/** 포커스를 에디터로 돌려 주는 체인. */
export const chainOf = (editor: Editor): LooseChain => editor.chain().focus() as unknown as LooseChain;
