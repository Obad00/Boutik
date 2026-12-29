/** Prix de la ligne, arrondi au franc. En centièmes entiers, exactement comme le serveur (App\Support\Money). */
export function lineTotal(price: number, quantity: number): number {
  return Math.floor((Math.round(price * 100) * Math.round(quantity * 100) + 5000) / 10000);
}

export function cartTotal(lines: { unit_price: number; quantity: number }[]): number {
  return lines.reduce((sum, l) => sum + lineTotal(l.unit_price, l.quantity), 0);
}
