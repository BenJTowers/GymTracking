const POUNDS_PER_KILOGRAM = 2.20462;

export function kgToLb(value: number) {
  return value * POUNDS_PER_KILOGRAM;
}

export function lbToKg(value: number) {
  return value / POUNDS_PER_KILOGRAM;
}

export function formatLb(valueKg: number) {
  return `${kgToLb(valueKg).toFixed(1).replace(/\.0$/, "")} lb`;
}

export function poundsForInput(valueKg: number) {
  return kgToLb(valueKg).toFixed(1);
}
