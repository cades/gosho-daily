const devices: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/Macintosh/, "Mac"],
  [/Windows/, "Windows"],
];

/** What to call the device a passkey was added on, from its User-Agent. */
export function deviceName(userAgent: string | null): string {
  return devices.find(([pattern]) => pattern.test(userAgent ?? ""))?.[1] ?? "其他裝置";
}
