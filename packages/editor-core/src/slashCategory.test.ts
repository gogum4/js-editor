import { describe, expect, it } from "vitest";

import { CORE_SLASH_ITEMS, slashCategoriesOf, slashItemCategory, type SlashItem } from "./lib/slashItems";

const custom = (id: string, category?: string): SlashItem => ({ id, label: id, description: "", keywords: [], ...(category ? { category } : {}) });

describe("슬래시 항목의 구역", () => {
  it("category가 없으면 id로 정한 분류, 소비자 항목은 other다", () => {
    expect(slashItemCategory({ id: "table" })).toBe("structure");
    expect(slashItemCategory({ id: "pageLink" })).toBe("other");
    expect(slashItemCategory({ id: "pageLink", category: "  위키  " })).toBe("위키");
  });

  it("기본 분류가 먼저, 소비자가 정한 이름은 처음 나온 차례로 뒤에 온다", () => {
    const items = [...CORE_SLASH_ITEMS, custom("pageLink", "위키"), custom("canvas", "위키"), custom("syncedBlock", "고급"), custom("x", "format"), custom("y")];
    const order = slashCategoriesOf(items);
    expect(order.slice(0, 4)).toEqual(["basic", "structure", "math", "format"]);
    expect(order.slice(4)).toEqual(["위키", "고급", "other"]);
  });

  it("항목이 없는 구역은 나오지 않는다", () => {
    expect(slashCategoriesOf([custom("a", "위키")])).toEqual(["위키"]);
  });
});
