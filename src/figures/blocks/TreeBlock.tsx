import type { FigureBlockOf } from "~/gosho-db/content";

import { useExplanation } from "../FigureSheets";
import { BlockHeading } from "./BlockHeading";
import { PhraseText } from "./PhraseText";

type TreeNode = FigureBlockOf<"tree">["nodes"][number];

const LINE = "absolute bg-figure-line";
const MOST_IN_ONE_ROW = 3;
const FEW_NODES = 4;

type Siblings = {
  siblings: TreeNode[];
  nodes: TreeNode[];
  hasWholeCard: boolean;
};

function readAloud({ name, relation, line }: TreeNode): string {
  return [name, relation, line].filter(Boolean).join("，");
}

function NodeBox({
  node,
  charactersPerLine,
  isTop = false,
  hasWholeCard,
}: {
  node: TreeNode;
  charactersPerLine: number;
  isTop?: boolean;
  hasWholeCard: boolean;
}) {
  const open = useExplanation()(node);
  const border = isTop ? "border-foreground" : "border-ring-xue";
  const width = hasWholeCard
    ? "mx-auto w-fit min-w-[8.5em] px-4"
    : "w-full px-1";
  const className = `relative block rounded-lg border-2 text-center leading-[1.35] ${border} ${width} ${
    isTop ? "bg-card py-1.5" : "bg-figure-fill py-1"
  }`;
  const content = (
    <span aria-hidden="true">
      <span className="block font-serif text-[0.9375rem] font-bold">
        <PhraseText text={node.name} charactersPerLine={charactersPerLine} />
      </span>
      {node.line && (
        <span
          className={`mt-0.5 inline-block text-balance rounded px-1 py-px text-[0.8125rem] ${
            node.tone === "alert"
              ? "bg-accent text-accent-foreground"
              : isTop
                ? "bg-figure-fill"
                : "bg-card"
          }`}
        >
          {node.line}
        </span>
      )}
    </span>
  );
  if (!open)
    return (
      <div className={className}>
        <span className="sr-only">{readAloud(node)}</span>
        {content}
      </div>
    );
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={readAloud(node)}
      onClick={open}
      className={`${className} after:absolute after:inset-x-0 after:-inset-y-1.5`}
    >
      {content}
    </button>
  );
}

function leafCount(node: TreeNode, nodes: TreeNode[]): number {
  const children = nodes.filter(({ parent }) => parent === node.id);
  return children.reduce((sum, child) => sum + leafCount(child, nodes), 0) || 1;
}

function nameLineLength(nodes: TreeNode[], hasWholeCard: boolean): number {
  if (hasWholeCard) return 8;
  return nodes.length > FEW_NODES ? 3 : 5;
}

function Branch({
  node,
  nodes,
  hasWholeCard = false,
}: {
  node: TreeNode;
  nodes: TreeNode[];
  hasWholeCard?: boolean;
}) {
  return (
    <>
      {node.relation && (
        <p
          aria-hidden="true"
          className="relative pb-0.5 text-center text-xs leading-[1.125rem] text-muted-foreground"
        >
          {node.relation}
        </p>
      )}
      <NodeBox
        node={node}
        charactersPerLine={nameLineLength(nodes, hasWholeCard)}
        hasWholeCard={hasWholeCard}
      />
      <Children of={node} nodes={nodes} hasWholeCard={hasWholeCard} />
    </>
  );
}

function Drop() {
  return (
    <span
      aria-hidden="true"
      className={`${LINE} left-1/2 top-0 h-2.5 w-0.5 -translate-x-1/2`}
    />
  );
}

function Bar({ from, to }: { from: string; to: string }) {
  return (
    <span
      aria-hidden="true"
      className={`${LINE} top-0 h-0.5`}
      style={{ left: from, right: to }}
    />
  );
}

const HALF_GAP = "-4px";
const CENTER = "calc(50% - 1px)";

function OneRow({ siblings, nodes, hasWholeCard }: Siblings) {
  return (
    <ul
      className="grid gap-x-2"
      style={{
        gridTemplateColumns: siblings
          .map((child) => `minmax(0, ${leafCount(child, nodes)}fr)`)
          .join(" "),
      }}
    >
      {siblings.map((child, index) => (
        <li key={child.id} className="relative pt-2.5">
          <Bar
            from={index === 0 ? CENTER : HALF_GAP}
            to={index === siblings.length - 1 ? CENTER : HALF_GAP}
          />
          <Drop />
          <Branch
            node={child}
            nodes={nodes}
            hasWholeCard={hasWholeCard && siblings.length === 1}
          />
        </li>
      ))}
    </ul>
  );
}

const RAIL = "-12px";
const COLUMNS = 6;

function FirstRowChild({
  child,
  nodes,
  isFirst,
  isLast,
}: {
  child: TreeNode;
  nodes: TreeNode[];
  isFirst: boolean;
  isLast: boolean;
}) {
  return (
    <>
      <Bar from={isFirst ? RAIL : HALF_GAP} to={isLast ? RAIL : HALF_GAP} />
      <Drop />
      {(isFirst || isLast) && (
        <span
          aria-hidden="true"
          className={`${LINE} -bottom-3 top-0 w-0.5 ${isFirst ? "-left-3" : "-right-3"}`}
        />
      )}
      <Branch node={child} nodes={nodes} />
    </>
  );
}

function SecondRowChild({
  child,
  nodes,
  isLeft,
}: {
  child: TreeNode;
  nodes: TreeNode[];
  isLeft: boolean;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={`absolute top-0 ${child.relation ? "h-10" : "h-[18px]"} w-3 border-b-2 border-figure-line ${isLeft ? "-left-3 border-l-2" : "-right-3 border-r-2"}`}
      />
      <Branch node={child} nodes={nodes} />
    </>
  );
}

function TwoRows({ siblings, nodes }: Siblings) {
  const inFirstRow = siblings.length - 2;
  return (
    <ul className="grid grid-cols-6 gap-x-2 gap-y-3 px-3">
      {siblings.map((child, index) =>
        index < inFirstRow ? (
          <li
            key={child.id}
            style={{ gridColumn: `span ${COLUMNS / inFirstRow}` }}
            className="relative pt-2.5"
          >
            <FirstRowChild
              child={child}
              nodes={nodes}
              isFirst={index === 0}
              isLast={index === inFirstRow - 1}
            />
          </li>
        ) : (
          <li key={child.id} className="relative col-span-3">
            <SecondRowChild
              child={child}
              nodes={nodes}
              isLeft={index === inFirstRow}
            />
          </li>
        ),
      )}
    </ul>
  );
}

function Children({
  of,
  nodes,
  hasWholeCard,
}: {
  of: TreeNode;
  nodes: TreeNode[];
  hasWholeCard: boolean;
}) {
  const children = nodes.filter(({ parent }) => parent === of.id);
  if (children.length === 0) return null;
  const Rows = children.length <= MOST_IN_ONE_ROW ? OneRow : TwoRows;
  return (
    <>
      <span
        aria-hidden="true"
        className="mx-auto block h-2 w-0.5 bg-figure-line"
      />
      <Rows siblings={children} nodes={nodes} hasWholeCard={hasWholeCard} />
    </>
  );
}

export function TreeBlock({
  block: { heading, nodes },
}: {
  block: FigureBlockOf<"tree">;
}) {
  const top = nodes.find(({ parent }) => parent === null);
  if (!top) return null;
  return (
    <div>
      <BlockHeading text={heading} />
      <ul>
        <li>
          <NodeBox
            node={top}
            charactersPerLine={nameLineLength(nodes, true)}
            isTop
            hasWholeCard
          />
          <Children of={top} nodes={nodes} hasWholeCard />
        </li>
      </ul>
    </div>
  );
}
