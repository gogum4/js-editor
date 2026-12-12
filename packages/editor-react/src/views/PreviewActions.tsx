import { useEffect, useRef, useState } from "react";

import { Icon, type IconName } from "../icons/Icon";

export interface PreviewAction {
  key: string;
  label: string;
  icon: IconName;
  /** 눌린 상태를 보이는 단추(코드 접기 등). */
  pressed?: boolean;
  /** 성공해도 결과 글(복사됨)을 띄우지 않는 동작(크게 보기·시점 초기화). */
  silent?: boolean;
  onClick: () => void | Promise<void>;
}

type Feedback = "idle" | "done" | "failed";

/**
 * 그림(다이어그램·그래프) 위에 마우스를 올리거나 포커스하면 오른쪽 위에 뜨는 동작 알약.
 * 동작이 거절되면(복사 실패 등) 그 단추 글자가 잠깐 `failedLabel`로 바뀐다. 성공하면 ✓와 `doneLabel`.
 */
export function PreviewActions({ label, actions, doneLabel, failedLabel }: { label: string; actions: PreviewAction[]; doneLabel: string; failedLabel: string }) {
  const [feedback, setFeedback] = useState<{ key: string; state: Feedback }>({ key: "", state: "idle" });
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const run = async (action: PreviewAction) => {
    let state: Feedback = "done";
    try {
      await action.onClick();
    } catch (error) {
      console.warn("동작을 하지 못했어요", error);
      state = "failed";
    }
    if ((action.silent || action.pressed !== undefined) && state === "done") return;
    setFeedback({ key: action.key, state });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFeedback({ key: "", state: "idle" }), 1500);
  };

  return (
    <div className="preview-actions" role="toolbar" aria-label={label} contentEditable={false}>
      {actions.map((action) => {
        const state = feedback.key === action.key ? feedback.state : "idle";
        return (
          <button
            key={action.key}
            type="button"
            data-preview-action={action.key}
            data-state={state}
            aria-pressed={action.pressed}
            aria-label={action.label}
            title={action.label}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => void run(action)}
          >
            <Icon name={state === "done" ? "check" : action.icon} size={14} />
            {state !== "idle" && <span aria-live="polite">{state === "done" ? doneLabel : failedLabel}</span>}
          </button>
        );
      })}
    </div>
  );
}
