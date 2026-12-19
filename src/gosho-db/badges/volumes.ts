export const SUPPLEMENT_VOLUME = 7;
export const SUPPLEMENT_VOLUME_NAME = "別冊";

export function volumeName(volume: number): string {
  return volume === SUPPLEMENT_VOLUME
    ? SUPPLEMENT_VOLUME_NAME
    : `第 ${volume} 冊`;
}
