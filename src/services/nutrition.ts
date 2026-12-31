import type { GrokAnalysisResult, NutritionPanel } from '@/constants/Types';

export function legacyPanels(result: GrokAnalysisResult): NutritionPanel[] {
  const n = result.nutrition_estimate;
  if (!n) return [];
  const values = [
    ['Sugars', n.sugars_g],
    ['Saturated fat', n.saturated_fat_g],
    ['Fibre', n.fiber_g],
    ['Sodium', n.sodium_g],
  ] as const;
  return [
    {
      basis: 'Per 100 g',
      kcal: null,
      kj: n.energy_kj,
      protein: n.protein_g,
      carbs: n.carbs_g,
      fat: n.fat_g,
      nutrients: values
        .filter(([, v]) => Number.isFinite(v))
        .map(([name, v]) => ({
          name,
          value: name === 'Sodium' ? formatMass(v, 'g', 'mg') : v + ' g',
        })),
    },
  ];
}

export function calories(panel: NutritionPanel) {
  if (panel.kcal != null) return panel.kcal;
  if (panel.kj == null) return null;
  const kcal = panel.kj / 4.184;
  return kcal > 0 && kcal < 0.1 ? '<0.1' : Math.round(kcal * 10) / 10;
}

export function unitWarning(panel: NutritionPanel) {
  if (
    panel.kj != null &&
    panel.kcal != null &&
    Math.abs(panel.kj / 4.184 - panel.kcal) > Math.max(5, panel.kcal * 0.08)
  )
    return 'The printed kcal and kJ values may refer to different portions. Check the original photo.';
  if (
    /\b100\s*g\b/i.test(panel.basis) &&
    (panel.protein ?? 0) + (panel.carbs ?? 0) + (panel.fat ?? 0) > 102
  )
    return 'The macros exceed 100 g. Check the serving column and units in the photo.';
  return '';
}

const factors: Record<string, number> = {
  g: 1,
  mg: 0.001,
  mcg: 0.000001,
  µg: 0.000001,
  μg: 0.000001,
};

function formatMass(value: number, from: string, to: string) {
  const converted = (value * factors[from]) / factors[to];
  return Number(converted.toPrecision(10)) + ' ' + to;
}

// Only convert unambiguous mass units. Salt is distinct from sodium.
// Keep inequalities and any printed daily percentages intact.
export function nutrientValue(name: string, raw: string) {
  if (name.includes('%') && /^[<>≤≥]?\s*\d+(?:[.,]\d+)?$/.test(raw.trim()))
    return raw.trim() + '%';
  const key = name.trim().toLowerCase();
  const target =
    /^(sodium|cholesterol|caffeine|calcium|potassium|iron|magnesium|zinc)$/.test(
      key,
    )
      ? 'mg'
      : /^(salt|sugars?|added sugars?|total sugars?|dietary fib(er|re)|fib(er|re)|saturated fat|trans fat|starch)$/.test(
            key,
          )
        ? 'g'
        : null;
  if (!target) return raw;
  const match = raw
    .trim()
    .match(
      /^([<>≤≥~≈]?\s*)(\d+(?:\.\d+)?)\s*(mg|mcg|µg|μg|g)(?=$|\s|\()([\s\S]*)$/i,
    );
  if (!match)
    return /^\d+(\.\d+)?$/.test(raw.trim()) ? raw + ' (unit unclear)' : raw;
  const [, prefix, number, unit, rest] = match;
  return prefix + formatMass(Number(number), unit.toLowerCase(), target) + rest;
}

export function displayPanel(panel: NutritionPanel): NutritionPanel {
  const nutrients = panel.nutrients.map((row) => ({
    ...row,
    value: nutrientValue(row.name, row.value),
  }));
  if (panel.kj != null)
    nutrients.unshift({ name: 'Energy (kJ)', value: panel.kj + ' kJ' });
  return { ...panel, nutrients };
}

export function onlyPercentages(panel: NutritionPanel) {
  return panel.nutrients.length > 0 && panel.nutrients.every(
    row => /^[<>≤≥]?\s*\d+(?:[.,]\d+)?\s*%$/.test(nutrientValue(row.name, row.value)),
  );
}
