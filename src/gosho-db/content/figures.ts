import { z } from "zod";

import { writtenSchema } from "./written";

const sources = z.array(z.string().min(1));
const heading = z.string().nullable();
const term = z.string().min(1).nullable();

const lunarDate = z
  .string()
  .regex(
    /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|30))?)?$/,
    "expected YYYY, YYYY-MM or YYYY-MM-DD in the lunar calendar",
  );

export const entityRefSchema = z.strictObject({
  kind: z.enum(["person", "place", "event"]),
  name: z.string().min(1),
});

const letterBlock = z.strictObject({
  type: z.literal("letter"),
  heading,
  quote: z.string().nullable(),
  signature: z.string().nullable(),
  address: z.string().nullable(),
  missing: z.string().nullable(),
  sources,
});

const peopleBlock = z.strictObject({
  type: z.literal("people"),
  heading,
  groups: z.array(
    z.strictObject({
      label: z.string(),
      receives: z.boolean().default(false),
      look: z.enum(["rows", "chips"]),
      partial: z.boolean(),
      note: z.string().nullable(),
      noteSources: sources,
      people: z.array(
        z.strictObject({
          name: z.string().min(1),
          line: z.string().nullable(),
          page: entityRefSchema.nullable(),
          term,
          sources,
        }),
      ),
    }),
  ),
});

const quotesBlock = z.strictObject({
  type: z.literal("quotes"),
  heading,
  quotes: z.array(
    z.strictObject({
      voice: z.enum(["speech", "letter"]),
      caption: z.string(),
      quote: z.string(),
      reply: z
        .strictObject({ caption: z.string(), text: z.string() })
        .nullable(),
      sources,
    }),
  ),
});

const factsBlock = z.strictObject({
  type: z.literal("facts"),
  heading,
  partial: z.boolean(),
  rows: z.array(
    z.strictObject({ label: z.string(), text: z.string(), term, sources }),
  ),
});

const timelineItem = z.strictObject({
  date: lunarDate.nullable(),
  leap: z.boolean(),
  dateEnd: lunarDate.nullable(),
  leapEnd: z.boolean(),
  label: z.string().nullable(),
  text: z.string(),
  gap: z.string().nullable(),
  sources,
});

const timelineZoom = z.strictObject({
  items: z
    .array(
      timelineItem.omit({ gap: true }).extend({
        text: z.string().nullable(),
        elapsed: z.string().min(1).nullable(),
        at: z.number().min(0).max(1),
      }),
    )
    .min(2)
    .max(4),
});

const timelineBlock = z.strictObject({
  type: z.literal("timeline"),
  heading,
  items: z.array(timelineItem.extend({ current: z.boolean().default(false) })),
  zoom: timelineZoom.nullable().default(null),
});

const thingsBlock = z.strictObject({
  type: z.literal("things"),
  heading,
  look: z.enum(["gift", "book"]),
  partial: z.boolean(),
  items: z.array(
    z.strictObject({
      name: z.string(),
      amount: z.string().nullable(),
      term,
      sources,
    }),
  ),
});

const goshoListBlock = z.strictObject({
  type: z.literal("gosho_list"),
  heading,
  partial: z.boolean(),
  items: z.array(
    z.strictObject({
      goshoId: z.string().min(1),
      title: z.string(),
      written: z.strictObject(writtenSchema.shape),
      recipient: z.string(),
      volume: z.number().int(),
      firstPage: z.number().int(),
      current: z.boolean(),
      note: z.string().nullable(),
      sources,
    }),
  ),
  byPlace: z
    .strictObject({
      groups: z.array(
        z.strictObject({
          label: z.string().min(1),
          from: lunarDate.nullable(),
          to: lunarDate.nullable(),
          goshoIds: z.array(z.string().min(1)).min(1),
          sources,
        }),
      ),
    })
    .nullable()
    .default(null),
});

const treeBlock = z.strictObject({
  type: z.literal("tree"),
  heading,
  nodes: z.array(
    z.strictObject({
      id: z.string().min(1),
      parent: z.string().min(1).nullable(),
      name: z.string(),
      relation: z.string().nullable(),
      line: z.string().nullable(),
      tone: z.literal("alert").nullable().default(null),
      page: entityRefSchema.nullable(),
      term,
      sources,
    }),
  ),
});

const compareBlock = z.strictObject({
  type: z.literal("compare"),
  question: z.string(),
  sides: z.array(
    z.strictObject({ who: z.string(), text: z.string(), sources }),
  ),
});

const textBlock = z.strictObject({
  type: z.literal("text"),
  heading,
  text: z.string(),
  sources,
});

const flowBlock = z.strictObject({
  type: z.literal("flow"),
  heading,
  causes: z.array(z.string()),
  result: z.string(),
  basis: z.string(),
  sources,
});

const crowdBlock = z.strictObject({
  type: z.literal("crowd"),
  heading,
  count: z.string(),
  who: z.string(),
  place: z.string(),
  sources,
});

export const PICTURE_DRAWINGS = [
  "clouded-mirror",
  "polished-mirror",
  "carp-below-falls",
  "dragon-above-falls",
  "turtle-and-driftwood",
  "leaking-ship",
  "ant-holed-ridge",
  "fire",
  "flowing-water",
  "bird-with-two-wings",
  "two-wheeled-cart",
  "white-ox-cart",
  "hen-on-eggs",
  "cow-and-calf",
  "oil-lamp",
  "winter-branch",
  "spring-branch",
  "rooted-tree",
  "bare-root-tree",
  "gold-in-worn-bag",
  "lotus-in-muddy-pond",
  "full-moon",
  "clouded-moon",
  "moon-in-pond",
  "rising-sun",
  "firefly",
  "cross-marked-cake",
  "snow",
  "lacquer-bowl",
  "neighing-horse-and-bird",
  "silent-horse",
  "roaring-lion",
  "barking-fox",
  "counting-neighbours-wealth",
  "empty-purse",
  "upright-body-and-shadow",
  "bent-body-and-shadow",
  "seeds",
  "sower",
  "field",
  "drunk-man-with-jewel",
  "wanderer-with-jewel",
  "caged-bird-singing",
  "birds-around-cage",
  "hen-and-chick-at-the-shell",
  "autumn-willow",
  "broken-clay-bowl",
  "broken-gold-bowl",
  "crystal-in-sunlight",
  "crystal-in-moonlight",
  "fire-making-tools",
  "sparks-on-tinder",
  "locked-store",
  "opened-store",
  "soil-on-fingernail",
  "great-earth",
  "tiny-seed",
  "spreading-banyan",
  "vine-on-short-pine",
  "vine-on-tall-pine",
  "withered-pine-and-vine",
  "muddy-water-without-moon",
  "tub-at-high-tide",
  "tub-at-low-tide",
  "hoofprint-puddle",
  "open-sea",
  "sleeping-lion",
  "angered-lion",
  "mad-elephant",
  "great-bird-on-branch",
  "wren-on-broken-branch",
  "taut-bow",
  "slack-bow",
  "pale-blue-cloth",
  "deep-blue-cloth",
  "small-boat",
  "great-ship",
  "robe-on-plum-tree",
  "sword-on-grave",
  "bowman-and-sun",
  "moon-and-three-stars",
  "step-on-thin-ice",
  "four-blossoms",
  "mother-with-sick-child",
  "father-with-needle",
] as const;

const pictureBlock = z.strictObject({
  type: z.literal("picture"),
  heading,
  panels: z
    .array(
      z.strictObject({
        drawing: z.enum(PICTURE_DRAWINGS),
        caption: z.string(),
        meaning: z.string().nullable(),
        term,
        sources,
      }),
    )
    .min(1)
    .max(3),
  between: z.string().nullable(),
});

const qaBlock = z.strictObject({
  type: z.literal("qa"),
  heading,
  items: z
    .array(
      z.strictObject({
        label: z.string().min(1),
        asker: z.string().min(1).nullable(),
        question: z.string().min(1),
        answerer: z.string().min(1).nullable(),
        answer: z.string().min(1),
        sources,
      }),
    )
    .min(1)
    .max(4),
});

export const figureBlockSchema = z.discriminatedUnion("type", [
  letterBlock,
  peopleBlock,
  quotesBlock,
  factsBlock,
  timelineBlock,
  thingsBlock,
  goshoListBlock,
  treeBlock,
  compareBlock,
  textBlock,
  flowBlock,
  crowdBlock,
  pictureBlock,
  qaBlock,
]);

export const figureCardSchema = z.strictObject({
  title: z.string().min(1),
  tab: z.string().min(1),
  form: z.enum(["letter", "work", "chart"]).default("letter"),
  event: z
    .strictObject({
      name: z.string().min(1),
      dateLine: z.string(),
      letterTiming: z.enum(["before", "sameYear", "during"]).nullable(),
      page: entityRefSchema.nullable(),
    })
    .nullable(),
  eventBlocks: z.array(figureBlockSchema),
  blocks: z.array(figureBlockSchema),
  sections: z.array(z.string().min(1)).min(1),
  extraItems: z.array(z.strictObject({ text: z.string(), sources })),
  reading: z.string().min(1).nullable().default(null),
});

export const entityPageSchema = z.strictObject({
  kind: entityRefSchema.shape.kind,
  name: z.string().min(1),
  aliases: z.array(z.string()),
  headword: z.string().min(1).nullable(),
  line: z.string(),
  facts: z.string(),
  received: z.array(z.string()),
  mentioned: z.array(z.string()),
  related: z.array(entityRefSchema),
  blocks: z.array(figureBlockSchema),
  underReview: z.boolean(),
});

export type EntityRef = z.infer<typeof entityRefSchema>;
export type EntityKind = EntityRef["kind"];
export type FigureBlock = z.infer<typeof figureBlockSchema>;
export type FigureBlockType = FigureBlock["type"];
export type FigureBlockOf<T extends FigureBlockType> = Extract<
  FigureBlock,
  { type: T }
>;
export type PictureDrawing = (typeof PICTURE_DRAWINGS)[number];
export type FigureCard = z.infer<typeof figureCardSchema>;
export type TimelineZoom = NonNullable<FigureBlockOf<"timeline">["zoom"]>;
export type GoshoPlaces = NonNullable<FigureBlockOf<"gosho_list">["byPlace"]>;
export type ContentEntityPage = z.infer<typeof entityPageSchema>;

export function entityRefsInBlocks(blocks: FigureBlock[]): EntityRef[] {
  return blocks
    .flatMap((block) => {
      if (block.type === "people")
        return block.groups.flatMap((group) => group.people);
      return block.type === "tree" ? block.nodes : [];
    })
    .flatMap(({ page }) => page ?? []);
}

export function entityRefsInCard(card: FigureCard): EntityRef[] {
  return [
    ...(card.event?.page ? [card.event.page] : []),
    ...entityRefsInBlocks([...card.eventBlocks, ...card.blocks]),
  ];
}
