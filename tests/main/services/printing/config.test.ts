import { it, expect } from 'vitest'
import { parsePrinterConfig } from '../../../../src/main/services/printing/config'

it('null → 80mm no-kick default', () => {
  expect(parsePrinterConfig(null)).toEqual({ widthMm: 80, drawerKick: false })
})

it('empty string → same 80mm no-kick default', () => {
  expect(parsePrinterConfig('')).toEqual({ widthMm: 80, drawerKick: false })
})

it('full valid config passes through with widthMm 58', () => {
  expect(
    parsePrinterConfig('{"widthMm":58,"drawerKick":true,"printerName":"X","netAddress":"1.2.3.4"}'),
  ).toEqual({ widthMm: 58, drawerKick: true, printerName: 'X', netAddress: '1.2.3.4' })
})

it('invalid widthMm coerces to 80 and missing drawerKick is false', () => {
  expect(parsePrinterConfig('{"widthMm":99}')).toEqual({
    printerName: undefined,
    widthMm: 80,
    drawerKick: false,
    netAddress: undefined,
  })
})

it('truthy drawerKick coerces to boolean true', () => {
  expect(parsePrinterConfig('{"drawerKick":1}').drawerKick).toBe(true)
})
