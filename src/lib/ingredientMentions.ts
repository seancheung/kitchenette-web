const wordCharacter = String.raw`[\p{Script=Latin}\p{Mark}\p{Number}_]`;
const startsWithWordCharacter = new RegExp(`^${wordCharacter}`, "u");
const endsWithWordCharacter = new RegExp(`${wordCharacter}$`, "u");

function ingredientPattern(name: string) {
  const literal = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Latin words need boundaries, while Han characters can touch the surrounding text.
  const before = startsWithWordCharacter.test(name) ? `(?<!${wordCharacter})` : "";
  const after = endsWithWordCharacter.test(name) ? `(?!${wordCharacter})` : "";
  return before + literal + after;
}

export function createIngredientMatcher(names: string[]) {
  const uniqueNames = [...new Set(names.map((name) => name.trim()).filter(Boolean))];
  const alternatives = uniqueNames.sort((a, b) => b.length - a.length).map(ingredientPattern);
  const pattern = alternatives.length ? new RegExp(alternatives.join("|"), "giu") : null;

  return (text: string) =>
    pattern
      ? Array.from(text.matchAll(pattern), (match) => ({
          start: match.index,
          end: match.index + match[0].length,
        }))
      : [];
}
