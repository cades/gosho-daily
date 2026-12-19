import { describe, expect, it } from "vitest";

import { completionStage } from "./completionStage";

const question = { id: "q1" };

describe("completionStage", () => {
  it("keeps the button until the reading is recorded", () => {
    expect(
      completionStage({ completed: false, question: null, badgeCount: 0 }),
    ).toBe("button");
  });

  it("shows the question before any new badge", () => {
    expect(completionStage({ completed: true, question, badgeCount: 2 })).toBe(
      "quiz",
    );
  });

  it("shows the question when there is no new badge", () => {
    expect(completionStage({ completed: true, question, badgeCount: 0 })).toBe(
      "quiz",
    );
  });

  it("shows new badges once the question is gone", () => {
    expect(
      completionStage({ completed: true, question: null, badgeCount: 1 }),
    ).toBe("badges");
  });

  it("shows the moment when there is nothing else to show", () => {
    expect(
      completionStage({ completed: true, question: null, badgeCount: 0 }),
    ).toBe("moment");
  });
});
