// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderAbcInto, renderAbcSvg } from "./renderer";
import { ABC_PLAYBACK_RATES, createAbcPlayer, supportsAbcAudio } from "./synth";

/** happy-dom에는 Web Audio 구현이 없어, 스케줄링·재생 상태 검증용 최소 가짜 AudioContext를 둔다. */
function installMockAudioContext() {
  let time = 0;
  const started: { freq: number; start: number; stop: number }[] = [];

  class FakeParam {
    value = 0;
    setValueAtTime(v: number) {
      this.value = v;
      return this;
    }
    linearRampToValueAtTime(v: number) {
      this.value = v;
      return this;
    }
    exponentialRampToValueAtTime(v: number) {
      this.value = v;
      return this;
    }
    cancelScheduledValues() {
      return this;
    }
  }

  class FakeAudioContext {
    state: AudioContextState = "running";
    destination = {};
    get currentTime() {
      return time;
    }
    async resume() {
      this.state = "running";
    }
    createGain() {
      return { gain: new FakeParam(), connect: vi.fn(), disconnect: vi.fn() };
    }
    createBiquadFilter() {
      return { type: "lowpass", Q: new FakeParam(), frequency: new FakeParam(), connect: vi.fn(), disconnect: vi.fn() };
    }
    createDynamicsCompressor() {
      return {
        threshold: new FakeParam(),
        knee: new FakeParam(),
        ratio: new FakeParam(),
        attack: new FakeParam(),
        release: new FakeParam(),
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
    }
    createOscillator() {
      const freq = new FakeParam();
      let startAt = 0;
      const osc = {
        type: "sine",
        frequency: freq,
        onended: null as null | (() => void),
        connect: vi.fn(),
        start(when = 0) {
          startAt = when;
        },
        stop(when = 0) {
          started.push({ freq: freq.value, start: startAt, stop: when });
        },
      };
      return osc;
    }
  }

  const prev = window.AudioContext;
  (window as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;
  return {
    started,
    advance(sec: number) {
      time += sec;
    },
    restore() {
      (window as unknown as { AudioContext: unknown }).AudioContext = prev;
    },
  };
}

describe("renderAbcInto / renderAbcSvg", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("빈 입력은 실패로 돌려준다", async () => {
    const host = document.createElement("div");
    expect(await renderAbcInto(host, "   \n")).toEqual({ ok: false, error: "" });
  });

  it("화음 진행 ABC를 SVG로 그리고 음표 이벤트를 뽑는다", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const abc = "X:1\nM:4/4\nL:1/4\nQ:1/4=120\nK:C\n[CEG] [FAc] [GBd] [ceg] |]";
    const result = await renderAbcInto(host, abc);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.score.svg).toContain("<svg");
    // 4개 화음 × 3음 = 12음표
    expect(result.score.notes).toHaveLength(12);
    expect(result.score.duration).toBeCloseTo(2, 2);
    expect(result.score.bpm).toBe(120);
  });

  it("renderAbcSvg는 임시 DOM을 정리하고 SVG 글자만 돌려준다", async () => {
    const before = document.body.childElementCount;
    const result = await renderAbcSvg("K:C\nC D E F |]");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.svg).toContain("<svg");
    expect(document.body.childElementCount).toBe(before);
  });
});

describe("createAbcPlayer", () => {
  let mockAudio: ReturnType<typeof installMockAudioContext>;

  beforeEach(() => {
    mockAudio = installMockAudioContext();
  });

  afterEach(() => {
    mockAudio.restore();
  });

  it("Web Audio로 음표를 스케줄하고 속도·반복·탐색·정지를 제어한다", async () => {
    expect(supportsAbcAudio()).toBe(true);
    expect(ABC_PLAYBACK_RATES).toContain(1);

    const el1 = document.createElement("span");
    const highlights: number[] = [];
    const player = createAbcPlayer(
      {
        notes: [
          { pitch: 60, cents: 0, start: 0, duration: 0.5, volume: 0.8 },
          { pitch: 64, cents: 0, start: 0, duration: 0.5, volume: 0.8 },
          { pitch: 67, cents: 0, start: 0.5, duration: 0.5, volume: 0.8 },
        ],
        duration: 1.0,
        timings: [{ startSec: 0, endSec: 0.5, elements: [el1] }],
      },
      {
        onHighlight: (els) => highlights.push(els.length),
      },
    );

    const ok = await player.play();
    expect(ok).toBe(true);
    expect(player.getState().playing).toBe(true);
    // 첫 화음(2음 × 3배음 = 6 오실레이터)이 즉시 스케줄된다.
    expect(mockAudio.started.length).toBeGreaterThanOrEqual(6);
    expect(highlights).toContain(1);

    player.setRate(0.5);
    expect(player.getState().rate).toBe(0.5);

    player.setLoop(true);
    expect(player.getState().loop).toBe(true);

    player.seek(0.5);
    expect(player.getState().currentSec).toBeCloseTo(0.5, 2);

    player.pause();
    expect(player.getState().playing).toBe(false);

    player.stop();
    expect(player.getState().currentSec).toBe(0);
    expect(highlights[highlights.length - 1]).toBe(0);

    player.destroy();
  });
});
