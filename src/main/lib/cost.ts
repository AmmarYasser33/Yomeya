import { roundHalfUp } from './money'

// qty<=0 edge: the incoming cost fully wins (avoids divide-by-zero / negative-base distortion).
export function weightedAverage(oldQty: number, oldAvg: number, inQty: number, inCost: number): number {
  if (oldQty <= 0) return inCost
  return roundHalfUp((oldQty * oldAvg + inQty * inCost) / (oldQty + inQty))
}

export function toBaseUnits(qty: number, bulkFactor: number | null | undefined, isBulk: boolean): number {
  return isBulk && bulkFactor ? qty * bulkFactor : qty
}

export function baseUnitCost(lineCost: number, qtyBase: number): number {
  if (qtyBase <= 0) return 0
  return roundHalfUp(lineCost / qtyBase)
}

export function valueDelta(qtyDelta: number, unitCostSnapshot: number): number {
  return qtyDelta * unitCostSnapshot
}
