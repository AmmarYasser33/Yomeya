import * as React from "react";

/**
 * Combined search + barcode field — the single input that anchors the
 * sale screen. Type to search by name, or scan a barcode into it.
 *
 * @startingPoint section="Forms" subtitle="Combined search + barcode field for the sale screen" viewport="700x120"
 */
export interface SearchBarcodeInputProps {
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  /** Fired on Enter — the matched item or scanned code. */
  onSubmit?: (value: string) => void;
  placeholder?: string;
  style?: React.CSSProperties;
}

export function SearchBarcodeInput(props: SearchBarcodeInputProps): JSX.Element;
