import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { EntityMap } from "./EntityMap";

test("marks the place with its caption and describes it for screen readers", () => {
  const svg = renderToStaticMarkup(
    createElement(EntityMap, {
      places: [{ name: "若宮", lonLat: [139.96, 35.73], scale: "point" }],
      caption: "富木常忍",
      label: "地圖：富木常忍住在若宮",
    }),
  );
  expect(svg).toContain('aria-label="地圖：富木常忍住在若宮"');
  expect(svg).toContain(">若宮</text>");
  expect(svg).toContain(">富木常忍</text>");
  expect(svg).not.toContain("<polygon");
});
