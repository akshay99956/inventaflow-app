export type VoiceProduct = {
  id: string;
  name: string;
};

export type VoiceItemMatch = {
  productId: string;
  productName: string;
  quantity: number;
};

const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  seventeen: "17",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
};

const UNITS = "kg|kgs|kilogram|kilograms|ltr|ltrs|liter|liters|litre|litres|pc|pcs|piece|pieces|box|boxes|pack|packs|set|sets|pair|pairs|g|gm|grams|ml|dozen|dozens";
const UNIT_PATTERN = new RegExp(`^(?:${UNITS})$`, "i");

function normalizeSpeech(value: string): string {
  return value
    .toLowerCase()
    .replace(/(\d)[.,](\d)/g, "$1.$2")
    .replace(/[^a-z0-9.]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word) => NUMBER_WORDS[word] ?? word)
    .join(" ");
}

function includesWholePhrase(text: string, phrase: string): boolean {
  if (!phrase) return false;
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, "i").test(text);
}

function bestProductMatch(query: string, products: VoiceProduct[]): VoiceProduct | null {
  const normalizedQuery = normalizeSpeech(query);
  if (!normalizedQuery) return null;

  const candidates = products
    .map((product) => ({ product, name: normalizeSpeech(product.name) }))
    .filter(({ name }) => name.length > 0);

  const exact = candidates.find(({ name }) => name === normalizedQuery);
  if (exact) return exact.product;

  const contained = candidates
    .filter(({ name }) => includesWholePhrase(normalizedQuery, name))
    .sort((a, b) => b.name.length - a.name.length)[0];
  if (contained) return contained.product;

  const partial = candidates
    .filter(({ name }) =>
      normalizedQuery.length >= 2 &&
      (name.startsWith(normalizedQuery) || includesWholePhrase(normalizedQuery, name))
    )
    .sort((a, b) => {
      const aStarts = a.name.startsWith(normalizedQuery) ? 1 : 0;
      const bStarts = b.name.startsWith(normalizedQuery) ? 1 : 0;
      return bStarts - aStarts || a.name.length - b.name.length;
    })[0];

  return partial?.product ?? null;
}

/**
 * Resolves commands such as "add 2 sugar", "two kg rice" and "milk 3 pcs".
 * A full spoken product name wins over a numeric suffix in that name.
 */
export function resolveVoiceItem(transcript: string, products: VoiceProduct[]): VoiceItemMatch | null {
  let command = normalizeSpeech(transcript)
    .replace(/^(?:please\s+)?(?:add|adding)\s+/, "")
    .trim();
  if (!command) return null;

  const directMatch = bestProductMatch(command, products);
  let quantity = 1;

  const leading = command.match(/^(\d+(?:\.\d+)?)\s+(.+)$/);
  if (leading) {
    quantity = Number(leading[1]);
    command = leading[2].trim();
    const firstWord = command.split(/\s+/)[0];
    if (UNIT_PATTERN.test(firstWord)) {
      command = command.slice(firstWord.length).trim();
    }
  } else if (!directMatch || normalizeSpeech(directMatch.name) !== command) {
    const trailing = command.match(new RegExp(`^(.+?)\\s+(\\d+(?:\\.\\d+)?)(?:\\s*(${UNITS}))?$`, "i"));
    if (trailing) {
      command = trailing[1].trim();
      quantity = Number(trailing[2]);
    }
  }

  if (!Number.isFinite(quantity) || quantity <= 0) return null;
  const product = bestProductMatch(command, products) ?? directMatch;
  if (!product) return null;

  return {
    productId: product.id,
    productName: product.name,
    quantity,
  };
}
