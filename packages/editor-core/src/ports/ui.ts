import type { Editor, NodeViewRenderer } from "@tiptap/core";
import type { SuggestionOptions } from "@tiptap/suggestion";

/**
 * 화면(뷰·메뉴·편집 창)을 core 밖에서 주입받는 접점 (docs/EDITOR-PACKAGE.md P5).
 * core의 확장은 스키마·명령·입력 규칙만 알고, 어떻게 그릴지는 `createCoreExtensions({ views, menus, ui })`로 받는다.
 * 주입하지 않으면 노드는 `renderHTML`의 기본 렌더로 그려지고, 메뉴와 편집 창은 뜨지 않는다 — React가 아닌 소비자도 core를 쓸 수 있다.
 */

/** 노드 확장이 받는 옵션: 노드 뷰(React 등)를 주입한다. 없으면 기본 렌더. */
export interface NodeViewOptions {
  nodeView: NodeViewRenderer | null;
}

/** 노드 이름별 뷰. 키는 확장 이름과 같다. */
export interface EditorViews {
  callout?: NodeViewRenderer;
  codeBlock?: NodeViewRenderer;
  image?: NodeViewRenderer;
  footnote?: NodeViewRenderer;
  toggle?: NodeViewRenderer;
  mathInline?: NodeViewRenderer;
  mathBlock?: NodeViewRenderer;
  /** 임베드 노드. 주입하지 않으면 코어의 DOM 화면(주소 입력 + iframe)을 쓴다. */
  embed?: NodeViewRenderer;
  /** 참조 노드. 주입하지 않으면 코어의 DOM 화면(해석기 기반 카드)을 쓴다. */
  reference?: NodeViewRenderer;
}

/** `@tiptap/suggestion`의 `render`(메뉴를 띄우고 갱신하고 닫는 훅 묶음). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type SuggestionRender = NonNullable<SuggestionOptions<any, any>["render"]>;

/** 블록 핸들의 `⋮⋮`을 눌렀을 때 동작 메뉴를 열어 달라는 요청. */
export interface BlockActionsRequest {
  editor: Editor;
  /** 바깥쪽(문서 바로 아래) 블록의 자리. */
  pos: number;
  /** 메뉴를 붙일 핸들의 화면 위치. */
  anchor: { left: number; top: number; bottom: number };
  /** 메뉴가 스스로 닫혔을 때(바깥 누름·Esc·동작 실행 뒤) 불러 핸들에 알린다. */
  onClose: () => void;
}

/** 블록 동작 메뉴의 손잡이. 에디터마다 하나 만들어진다. */
export interface BlockActionsMenu {
  open(request: BlockActionsRequest): void;
  close(): void;
}

/** 블록 동작 메뉴를 만드는 공장. core는 React를 모르므로 그리는 쪽(`editor-react`)이 주입한다. */
export type BlockActionsRender = () => BlockActionsMenu;

export interface EditorMenus {
  /** 블록 핸들의 동작 메뉴(복제·종류 바꾸기·이동·삭제). 주입하지 않으면 `⋮⋮`은 블록을 선택하기만 한다. */
  blockActions?: BlockActionsRender;
  /** `/` 명령 메뉴. */
  slash?: SuggestionRender;
  /** 이모지 자동완성 메뉴(`:`로 연다, `createCoreExtensions({ extras: { emoji: true } })`). 항목은 `{ name, emoji }`이고 `command(항목)`을 부르면 입력된다. */
  emoji?: SuggestionRender;
  /** 코드 블록 자동완성 메뉴. */
  codeCompletion?: SuggestionRender;
}

/** 편집 창을 여는 접점(수식·각주). 창 자체는 소비자가 그린다. */
export interface EditorUi {
  openMathEditor(editor: Editor, pos: number): void;
  openFootnoteEditor(editor: Editor, pos: number): void;
}

/** 편집 창이 없는 소비자의 기본값: 아무것도 열지 않는다. */
export const noUi: EditorUi = {
  openMathEditor: () => {},
  openFootnoteEditor: () => {},
};
