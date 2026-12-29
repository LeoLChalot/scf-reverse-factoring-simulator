export function fmt(n: number): string {
  return `${Math.round(n).toLocaleString('fr-FR')} €`;
}

export function fmtRate(rate: number): string {
  return `${rate.toLocaleString('fr-FR')} %`;
}
