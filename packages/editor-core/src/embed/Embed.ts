import { type Editor, mergeAttributes, Node } from "@tiptap/core";
import type { Node as PmNode } from "@tiptap/pm/model";

import { blueskyProfile, detectEmbed, EMBED_DEFAULT_SIZE, EMBED_IFRAME_ALLOW, embedSource, isEmbedProvider, normalizeEmbedSize, normalizeEmbedTarget, withBlueskyDid } from "@gogum4/editor-schema/embed";
import { portsOf, stringsOf } from "../ports/editorPorts";
import type { NodeViewOptions } from "../ports/ui";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    embed: {
      /** 주소로 임베드를 커서 자리에 끼운다. 지원하지 않는 주소면 하지 않는다. */
      insertEmbed: (url: string) => ReturnType;
      /** 주소를 적는 빈 임베드 카드를 끼운다(`/임베드`). */
      insertEmptyEmbed: () => ReturnType;
    };
  }
}

/**
 * 외부 임베드 노드(영상·게시물): 문서에는 정규화한 원래 주소(`url`)와 공급자(`provider`), 선택 크기(`width`·`height`)만 저장한다.
 * 주소 하나로 공급자를 알아내고(`detectEmbed`), 허용한 도메인의 iframe만 그린다(`embedSource`). `createCoreExtensions({ embed: true })`로 켠다 —
 * 노드를 더하는 것이므로 본문을 저장하는 소비자는 본문 스키마 버전을 올려야 한다(노트 앱은 켜지 않는다). 기본 화면은 React 없이 DOM으로 그린다.
 * `url`이 비어 있으면 주소를 적는 입력 상자가 보인다(`/임베드`가 이 상태로 끼운다).
 */
export const Embed = Node.create<NodeViewOptions>({
  name: "embed",
  addOptions: () => ({ nodeView: null }),
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      provider: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-provider") ?? "",
        renderHTML: (attributes) => (isEmbedProvider(attributes.provider) ? { "data-provider": attributes.provider } : {}),
      },
      url: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-url") ?? "",
        renderHTML: (attributes) => ({ "data-url": String(attributes.url ?? "") }),
      },
      width: {
        default: null,
        parseHTML: (element) => normalizeEmbedSize(element.getAttribute("data-width")),
        renderHTML: (attributes) => {
          const width = normalizeEmbedSize(attributes.width);
          return width === null ? {} : { "data-width": String(width) };
        },
      },
      height: {
        default: null,
        parseHTML: (element) => normalizeEmbedSize(element.getAttribute("data-height")),
        renderHTML: (attributes) => {
          const height = normalizeEmbedSize(attributes.height);
          return height === null ? {} : { "data-height": String(height) };
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-embed]" }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ["div", mergeAttributes({ "data-embed": "", class: "md-embed" }, HTMLAttributes), String(node.attrs.url ?? "")];
  },

  addNodeView() {
    return this.options.nodeView ?? embedDomView;
  },

  addCommands() {
    return {
      insertEmbed:
        (url) =>
        ({ commands }) => {
          const target = detectEmbed(url);
          return target === null ? false : commands.insertContent({ type: this.name, attrs: { provider: target.provider, url: target.url } });
        },
      insertEmptyEmbed:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { provider: "", url: "" } }),
    };
  },
});

/** 입력 글을 받아들이는 방법: 외부 공급자면 그 노드로, 소비자의 참조 대상이면 참조 노드로 바꾼다. 둘 다 아니면 false. */
export function applyEmbedInput(editor: Editor, pos: number, input: string): boolean {
  const node = editor.state.doc.nodeAt(pos);
  if (!node || node.type.name !== "embed") return false;
  const target = detectEmbed(input);
  if (target !== null) {
    editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, provider: target.provider, url: target.url }));
    return true;
  }
  const reference = portsOf(editor).parseEmbedInput?.(input.trim()) ?? null;
  const referenceType = editor.schema.nodes.reference;
  if (reference !== null && referenceType) {
    const attrs = { kind: reference.kind, id: reference.id, props: reference.props ?? null };
    editor.view.dispatch(editor.state.tr.replaceWith(pos, pos + node.nodeSize, referenceType.create(attrs)));
    return true;
  }
  return false;
}

/** 입력 상자 밑에 보여 주는 지원 서비스 이름(고유 이름이라 번역하지 않는다). */
const PROVIDER_NAMES: Readonly<Record<string, string>> = { youtube: "YouTube", x: "X", instagram: "Instagram", pinterest: "Pinterest", soundcloud: "SoundCloud", bluesky: "Bluesky" };
/** 너비 프리셋(본문 폭 대비). */
const WIDTH_PRESETS = [50, 75, 100] as const;

/** 기본 DOM 화면: 주소가 있으면 iframe과 작은 줄(원본 열기·주소 바꾸기), 없거나 바꾸는 중이면 주소 입력 상자. */
function embedDomView({ node: initial, editor, getPos }: { node: PmNode; editor: Editor; getPos: () => number | undefined }) {
  let node = initial;
  const strings = stringsOf(editor).embed;

  const dom = document.createElement("div");
  dom.className = "md-embed";
  dom.setAttribute("data-embed", "");
  dom.contentEditable = "false";

  let editing = false;
  // 핸들 주소의 Bluesky 임베드는 DID로 바꿔야 그려진다 — 같은 주소는 한 번만 알아본다.
  let resolving: string | null = null;

  const resolveBluesky = (target: { provider: "bluesky"; url: string }) => {
    const resolver = portsOf(editor).resolveBlueskyHandle;
    const info = blueskyProfile(target);
    if (resolver === undefined || info === null || resolving === target.url) return;
    resolving = target.url;
    void resolver(info.profile)
      .then((did) => {
        const pos = getPos();
        const current = pos === undefined ? null : editor.state.doc.nodeAt(pos);
        if (did === null || pos === undefined || current === null || current.type.name !== "embed" || current.attrs.url !== target.url) return;
        const next = withBlueskyDid(target, did);
        if (next !== null) editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, url: next.url }));
      })
      .catch(() => {});
  };

  const render = () => {
    dom.replaceChildren();
    const target = normalizeEmbedTarget(node.attrs.provider, node.attrs.url);
    dom.setAttribute("data-provider", target?.provider ?? "");
    dom.setAttribute("data-url", String(node.attrs.url ?? ""));
    if (target === null || editing) {
      dom.setAttribute("data-state", "input");
      renderInput(target === null ? "" : target.url);
      return;
    }
    dom.setAttribute("data-state", "ready");
    const src = embedSource(target);
    if (src === null && target.provider === "bluesky") resolveBluesky({ provider: "bluesky", url: target.url });
    const defaults = EMBED_DEFAULT_SIZE[target.provider];
    const width = normalizeEmbedSize(node.attrs.width) ?? defaults.width;
    const height = normalizeEmbedSize(node.attrs.height);
    const frame = document.createElement("div");
    frame.className = "md-embed-frame";
    frame.style.width = `${width}px`;
    frame.style.maxWidth = "100%";
    // 아직 그릴 수 없는 임베드(DID를 알아내는 중인 Bluesky)는 틀 없이 원본 링크만 보인다.
    if (src === null) frame.style.display = "none";
    frame.dataset.loading = src === null ? "false" : "true";
    if (height === null && defaults.aspect) frame.style.aspectRatio = `${defaults.width} / ${defaults.height}`;
    else frame.style.height = `${height ?? defaults.height}px`;
    if (src !== null) {
      const iframe = document.createElement("iframe");
      iframe.src = src;
      iframe.title = strings.frameTitle(target.provider);
      iframe.loading = "lazy";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-presentation");
      iframe.setAttribute("allow", EMBED_IFRAME_ALLOW[target.provider]);
      iframe.allowFullscreen = target.provider === "youtube";
      // 불러오는 동안은 틀에 반짝이는 바탕이 깔린다.
      iframe.addEventListener("load", () => {
        frame.dataset.loading = "false";
        frame.removeAttribute("aria-busy");
      });
      frame.setAttribute("aria-busy", "true");
      frame.append(iframe);
    }
    const bar = document.createElement("div");
    bar.className = "md-embed-bar";
    const open = document.createElement("a");
    open.href = target.url;
    open.target = "_blank";
    open.rel = "noopener noreferrer nofollow";
    open.textContent = strings.open;
    const change = document.createElement("button");
    change.type = "button";
    change.textContent = strings.edit;
    change.addEventListener("click", () => {
      editing = true;
      render();
    });
    const presets = document.createElement("span");
    presets.className = "md-embed-widths";
    presets.setAttribute("role", "group");
    presets.setAttribute("aria-label", strings.widthLabel);
    const full = dom.clientWidth;
    WIDTH_PRESETS.forEach((percent) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${percent}%`;
      button.dataset.widthPreset = String(percent);
      const pressed = full > 0 && Math.abs(width / full - percent / 100) < 0.03;
      button.setAttribute("aria-pressed", String(pressed));
      button.addEventListener("click", () => {
        const pos = getPos();
        const available = dom.clientWidth;
        if (pos === undefined || available <= 0) return;
        editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, width: Math.round((available * percent) / 100) }));
      });
      presets.append(button);
    });
    bar.append(open, change, presets);
    dom.append(frame, bar);
  };

  const renderInput = (value: string) => {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "md-embed-input";
    input.placeholder = strings.placeholder;
    input.value = value;
    input.setAttribute("aria-label", strings.placeholder);
    const message = document.createElement("div");
    message.className = "md-embed-message";
    message.setAttribute("role", "status");

    const commit = () => {
      const text = input.value.trim();
      const pos = getPos();
      if (text === "" || pos === undefined) return;
      if (applyEmbedInput(editor, pos, text)) {
        editing = false;
        return;
      }
      message.textContent = strings.invalid;
    };
    const cancel = () => {
      const pos = getPos();
      if (pos === undefined) return;
      editing = false;
      // 아직 주소가 없던 카드는 지우고, 바꾸던 카드는 그대로 둔다.
      if (normalizeEmbedTarget(node.attrs.provider, node.attrs.url) === null) {
        editor.view.dispatch(editor.state.tr.delete(pos, pos + node.nodeSize));
        editor.commands.focus();
      } else render();
    };
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Enter") {
        event.preventDefault();
        commit();
      } else if (event.key === "Escape") {
        event.preventDefault();
        cancel();
      }
    });
    input.addEventListener("input", () => {
      message.textContent = "";
    });
    const chips = document.createElement("div");
    chips.className = "md-embed-chips";
    chips.setAttribute("aria-label", strings.supported);
    for (const name of Object.values(PROVIDER_NAMES)) {
      const chip = document.createElement("span");
      chip.className = "md-embed-chip";
      chip.textContent = name;
      chips.append(chip);
    }
    const row = document.createElement("div");
    row.className = "md-embed-row";
    const apply = document.createElement("button");
    apply.type = "button";
    apply.className = "md-embed-apply";
    apply.textContent = strings.apply;
    apply.addEventListener("click", commit);
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "md-embed-cancel";
    cancelButton.textContent = strings.cancel;
    cancelButton.addEventListener("click", cancel);
    row.append(input, apply, cancelButton);
    dom.append(row, message, chips);
    // 방금 끼운 빈 카드는 바로 적을 수 있게 포커스를 준다.
    queueMicrotask(() => {
      if (dom.isConnected) input.focus();
    });
  };

  render();

  return {
    dom,
    update(next: PmNode) {
      if (next.type !== node.type) return false;
      node = next;
      editing = false;
      render();
      return true;
    },
    // 입력 상자의 키·붙여넣기는 에디터가 가로채지 않는다.
    stopEvent: (event: Event) => event.target instanceof HTMLElement && (event.target.tagName === "INPUT" || event.target.tagName === "BUTTON" || event.target.tagName === "A"),
    ignoreMutation: () => true,
  };
}
