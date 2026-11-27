import type { CardCategoryId, PlayableCardCategoryId } from "../types";
import type { Language } from "../context/LanguageContext";

export const TOTAL_CARD_PAIRS = 75;
export const CARD_ASSET_VERSION = "20261126-border-map-v1";

export const CARD_IDS_BY_CATEGORY: Record<PlayableCardCategoryId, readonly number[]> = {
  general: [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14,
    15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28,
  ],
  "puerto-rico": [
    29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39,
    40, 41, 42, 43, 44, 45, 46, 47, 48, 49,
  ],
  "sexual-health": [50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62],
  identities: [63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75],
};

const ALL_CARD_IDS = Object.values(CARD_IDS_BY_CATEGORY).flat();

export function versionCardAsset(path: string) {
  return `${path}?v=${CARD_ASSET_VERSION}`;
}

export function getCardImage(cardId: number) {
  return versionCardAsset(`/cards-v2/card-${cardId}.webp`);
}

export type CardCategoryDefinition = {
  id: CardCategoryId;
  color: string;
  accent: string;
  start: number;
  end: number;
  count: number;
  cardIds: readonly number[];
  backImage: string;
};

export const CARD_CATEGORIES: CardCategoryDefinition[] = [
  { id: "all", color: "#7b4fd3", accent: "rainbow", start: 1, end: 75, count: 75, cardIds: ALL_CARD_IDS, backImage: versionCardAsset("/cards-v2/back.webp") },
  { id: "general", color: "#eb1f9c", accent: "pink", start: 1, end: 28, count: 28, cardIds: CARD_IDS_BY_CATEGORY.general, backImage: versionCardAsset("/cards-v2/back-general.webp") },
  { id: "puerto-rico", color: "#2ca342", accent: "green", start: 29, end: 49, count: 21, cardIds: CARD_IDS_BY_CATEGORY["puerto-rico"], backImage: versionCardAsset("/cards-v2/back-puerto-rico.webp") },
  { id: "sexual-health", color: "#f46734", accent: "orange", start: 50, end: 62, count: 13, cardIds: CARD_IDS_BY_CATEGORY["sexual-health"], backImage: versionCardAsset("/cards-v2/back-sexual-health.webp") },
  { id: "identities", color: "#7fc0c4", accent: "blue", start: 63, end: 75, count: 13, cardIds: CARD_IDS_BY_CATEGORY.identities, backImage: versionCardAsset("/cards-v2/back-identities.webp") },
];

export const PLAYABLE_CATEGORIES = CARD_CATEGORIES.slice(1) as Array<CardCategoryDefinition & { id: PlayableCardCategoryId }>;
export const ALL_CATEGORY_IDS = PLAYABLE_CATEGORIES.map((category) => category.id);
const PLAYABLE_CATEGORY_SET = new Set<PlayableCardCategoryId>(ALL_CATEGORY_IDS);

const LABELS: Record<Exclude<CardCategoryId, "all">, { es: string; en: string }> = {
  general: { es: "Asuntos LGBTQIA+ generales", en: "General LGBTQIA+ topics" },
  "puerto-rico": { es: "Puerto Rico / ser boricua", en: "Puerto Rico / being Puerto Rican" },
  "sexual-health": { es: "Salud sexual cuir / LGBTQIA+", en: "Queer / LGBTQIA+ sexual health" },
  identities: { es: "Identidades de género y orientaciones sexuales", en: "Gender identities and sexual orientations" },
};

export function getCategoryLabel(id: CardCategoryId, language: Language) {
  if (id === "all") return language === "es" ? "Todas las categorías" : "All categories";
  return LABELS[id][language];
}

export function getCategory(id: CardCategoryId) {
  return CARD_CATEGORIES.find((category) => category.id === id) ?? CARD_CATEGORIES[0];
}

export function normalizeCategorySelection(categories: readonly PlayableCardCategoryId[]) {
  return [...new Set(categories)].filter(
    (category): category is PlayableCardCategoryId => PLAYABLE_CATEGORY_SET.has(category)
  );
}

export function getCardIds(selection: CardCategoryId | readonly PlayableCardCategoryId[]) {
  if (typeof selection === "string") {
    const category = getCategory(selection);
    return [...category.cardIds];
  }
  return normalizeCategorySelection(selection).flatMap((id) => {
    const category = getCategory(id);
    return [...category.cardIds];
  });
}

export function getCardCategory(cardId: number) {
  return PLAYABLE_CATEGORIES.find((category) => category.cardIds.includes(cardId)) ?? PLAYABLE_CATEGORIES[0];
}

export function getSelectedPairCount(categories: readonly PlayableCardCategoryId[]) {
  return getCardIds(categories).length;
}

export function getCategoriesLabel(categories: readonly PlayableCardCategoryId[], language: Language) {
  if (categories.length === 0) return language === "es" ? "Ninguna seleccionada" : "None selected";
  if (categories.length === PLAYABLE_CATEGORIES.length) return getCategoryLabel("all", language);
  if (categories.length === 1) return getCategoryLabel(categories[0], language);
  return language === "es" ? `${categories.length} categorías` : `${categories.length} categories`;
}

export function getCategoryBoardSizes(categoryId: CardCategoryId, language: Language) {
  const count = getCategory(categoryId).count;
  const base = [
    { pairs: 6, name: language === "es" ? "Rápido" : "Quick" },
    { pairs: 12, name: language === "es" ? "Clásico" : "Classic" },
    { pairs: 20, name: language === "es" ? "Desafío" : "Challenge" },
    { pairs: 40, name: language === "es" ? "Experto" : "Expert" },
  ].filter((size) => size.pairs < count);
  return [...base, {
    pairs: count,
    name: categoryId === "all"
      ? (language === "es" ? "Baraja completa" : "Full deck")
      : (language === "es" ? "Categoría completa" : "Full category"),
  }].map((size) => ({ ...size, detail: `${size.pairs * 2} ${language === "es" ? "cartas" : "cards"}` }));
}
