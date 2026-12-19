import Link from "next/link";
import { acceptRouteAction } from "~/actions/acceptRouteAction";
import type { FinishedRoute } from "~/practice/routeChallenge";

import { primaryButtonClass, secondaryButtonClass } from "~/components/styles";

export function NextRouteSuggestion({
  finished,
  align = "start",
}: {
  finished: FinishedRoute;
  align?: "start" | "center";
}) {
  const centered = align === "center";
  return (
    <div
      className={`flex w-full min-w-0 flex-col gap-2 ${centered ? "items-center text-center" : "items-start"}`}
    >
      <p className="min-w-0 max-w-full break-words font-serif text-lg font-bold text-foreground">
        〈{finished.title}〉走完了！
      </p>
      {finished.next ? (
        <>
          <p className="min-w-0 max-w-full break-words text-sm text-foreground">
            接下來推薦你挑戰新路線〈{finished.next.title}〉
          </p>
          <div
            className={`mt-1 flex flex-wrap gap-3 ${centered ? "justify-center" : ""}`}
          >
            <form action={acceptRouteAction}>
              <input
                type="hidden"
                name="routeId"
                value={finished.next.routeId}
              />
              <button type="submit" className={primaryButtonClass}>
                接受挑戰
              </button>
            </form>
            <Link href="/settings/challenge" className={secondaryButtonClass}>
              換一條路線
            </Link>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">目前的路線都讀完了。</p>
      )}
    </div>
  );
}
