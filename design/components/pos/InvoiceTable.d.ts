import * as React from "react";

export interface InvoiceRow {
  name: string;
  qty: number;
  price: number;
  /** Optional inline note, e.g. variant or "بيع سريع". */
  note?: string;
}

/**
 * Dense invoice line table with a highlighted current row.
 *
 * @startingPoint section="POS" subtitle="Dense invoice line table" viewport="760x320"
 */
export interface InvoiceTableProps {
  rows: InvoiceRow[];
  /** Index of the highlighted current row. */
  activeIndex?: number;
  onRowClick?: (index: number) => void;
  style?: React.CSSProperties;
}

export function InvoiceTable(props: InvoiceTableProps): JSX.Element;
