const D1_CONNECTIONS_PER_REQUEST = 6;
const TRIP_MS = 25;

export type RoundTripCounter = {
  d1: D1Database;
  /** Runs the work and reports how many times it waited for the database. */
  measure<T>(work: () => Promise<T>): Promise<{ result: T; trips: number }>;
};

/**
 * Wraps a D1 database so that tests can count round trips. Queries sent
 * together travel together, up to D1's limit of six at once, as they do from
 * a Worker that is far from its database.
 */
export function countRoundTrips(database: D1Database): RoundTripCounter {
  let trips = 0;
  let waiting: (() => void)[] = [];

  function depart() {
    trips += 1;
    const leaving = waiting.splice(0, D1_CONNECTIONS_PER_REQUEST);
    if (waiting.length > 0) setTimeout(depart, TRIP_MS);
    for (const leave of leaving) leave();
  }

  function trip(): Promise<void> {
    return new Promise((resolve) => {
      waiting.push(resolve);
      if (waiting.length === 1) setTimeout(depart, TRIP_MS);
    });
  }

  const SENDS = new Set<PropertyKey>(["raw", "all", "run", "first"]);
  function counted(statement: D1PreparedStatement): D1PreparedStatement {
    return new Proxy(statement, {
      get(target, property) {
        const value = Reflect.get(target, property, target) as unknown;
        if (typeof value !== "function") return value;
        if (property === "bind")
          return (...values: unknown[]) => counted(target.bind(...values));
        if (SENDS.has(property))
          return async (...args: unknown[]) => {
            await trip();
            return value.apply(target, args) as unknown;
          };
        return value.bind(target) as unknown;
      },
    });
  }

  const d1 = new Proxy(database, {
    get(target, property) {
      if (property === "prepare")
        return (sql: string) => counted(target.prepare(sql));
      const value = Reflect.get(target, property, target) as unknown;
      return typeof value === "function"
        ? (value.bind(target) as unknown)
        : value;
    },
  });

  return {
    d1,
    async measure(work) {
      trips = 0;
      waiting = [];
      const result = await work();
      return { result, trips };
    },
  };
}
