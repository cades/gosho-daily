const BRACKETS = /[\s（）()「」〈〉、・]/g;

export function sealCharacters(names: string[]): string[] {
  const spelled = names.map((name) => [...name.replace(BRACKETS, "")]);
  const isShared = (character: string, owner: number) =>
    spelled.some((name, i) => i !== owner && name.includes(character));
  const firstRepeats = (owner: number) =>
    spelled.some((name, i) => i !== owner && name[0] === spelled[owner]![0]);

  const characters = spelled.map((name, index) => {
    const [first = ""] = name;
    if (!firstRepeats(index)) return first;
    return name.find((character) => !isShared(character, index)) ?? first;
  });

  characters.forEach((character, index) => {
    if (characters.indexOf(character) === characters.lastIndexOf(character))
      return;
    characters[index] =
      spelled[index]!.find((other) => !characters.includes(other)) ?? character;
  });
  return characters;
}
