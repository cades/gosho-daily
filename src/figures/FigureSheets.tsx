"use client";

import { createContext, useContext, useId, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { PanelDialog } from "~/reading/components/PanelDialog";
import { useSources } from "~/reading/components/SourceContext";
import type { EntityBrief } from "~/reading/load";

import type { EntityRef } from "~/gosho-db/content";

import { EntitySheet } from "./EntitySheet";
import { GoshoListSheet } from "./GoshoListSheet";
import type { GoshoList } from "./GoshoListSheet";
import { SectionsSheet } from "./SectionsSheet";
import type { CardSections } from "./SectionsSheet";

type Sheet =
  | { kind: "entity"; entity: EntityBrief }
  | { kind: "goshoList"; list: GoshoList }
  | { kind: "sections"; content: CardSections };

type FigureSheetsValue = {
  entityOf(ref: EntityRef): EntityBrief | null;
  openEntity(entity: EntityBrief): void;
  openTerm(headword: string): void;
  openGoshoList(list: GoshoList): void;
  openSections(content: CardSections): void;
};

const FigureSheetsContext = createContext<FigureSheetsValue | null>(null);

export function useFigureSheets(): FigureSheetsValue {
  const value = useContext(FigureSheetsContext);
  if (!value)
    throw new Error("useFigureSheets must be used inside FigureSheets");
  return value;
}

type Explained = { page?: EntityRef | null; term: string | null };

export function useExplanation(): (item: Explained) => (() => void) | null {
  const { dictionary } = useSources();
  const { entityOf, openEntity, openTerm } = useFigureSheets();
  return ({ page, term }) => {
    const entity = page ? entityOf(page) : null;
    if (entity) return () => openEntity(entity);
    if (term && dictionary[term]?.length) return () => openTerm(term);
    return null;
  };
}

function titleOf(sheet: Sheet): string {
  switch (sheet.kind) {
    case "entity":
      return sheet.entity.name;
    case "goshoList":
      return sheet.list.title;
    case "sections":
      return sheet.content.card.title;
  }
}

function SheetBody({ sheet }: { sheet: Sheet }) {
  switch (sheet.kind) {
    case "entity":
      return <EntitySheet entity={sheet.entity} />;
    case "goshoList":
      return <GoshoListSheet list={sheet.list} />;
    case "sections":
      return <SectionsSheet content={sheet.content} />;
  }
}

export function FigureSheets({
  entities,
  children,
}: {
  entities: EntityBrief[];
  children: ReactNode;
}) {
  const { openTerm } = useSources();
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const titleId = useId();

  const value = useMemo<FigureSheetsValue>(
    () => ({
      entityOf: ({ kind, name }) =>
        entities.find((e) => e.kind === kind && e.name === name) ?? null,
      openEntity: (entity) => setSheet({ kind: "entity", entity }),
      openTerm,
      openGoshoList: (list) => setSheet({ kind: "goshoList", list }),
      openSections: (content) => setSheet({ kind: "sections", content }),
    }),
    [entities, openTerm],
  );

  return (
    <FigureSheetsContext.Provider value={value}>
      {children}
      <PanelDialog
        open={sheet !== null}
        onClose={() => setSheet(null)}
        labelledBy={titleId}
        title={
          sheet && (
            <h2 id={titleId} className="font-serif text-lg font-bold">
              {titleOf(sheet)}
            </h2>
          )
        }
      >
        {sheet && <SheetBody sheet={sheet} />}
      </PanelDialog>
    </FigureSheetsContext.Provider>
  );
}
