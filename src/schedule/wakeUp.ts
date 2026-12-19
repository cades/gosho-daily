/** What the Cron Trigger does each time it fires. */
export async function wakeUp(work: {
  startFetching: () => Promise<void>;
  sendDue: () => Promise<void>;
}): Promise<void> {
  await work.startFetching().catch((error: unknown) => {
    console.error("Could not start fetching the 御書", error);
  });
  await work.sendDue();
}
