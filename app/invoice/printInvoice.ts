export type PrintableInvoiceItem = {
  product: string;
  hsn: string;
  batchNo: string;
  expiry: string;
  quantity: number;
  free: string;
  mrp: string;
  ptr: number;
  rate: number;
  discount: number;
  gst: number;
  amount: number;
  sgstAmount: number;
  cgstAmount: number;
  total: number;
};

export type PrintableCustomer = {
  customerName: string;
  address: string;
  city: string;
  state: string;
  pin: string;
  phone: string;
  dlNo: string;
  gstin: string;
};

export type PrintableInvoice = {
  invoiceNo: string;
  invoiceDate: string;
  customer: PrintableCustomer;
  items: PrintableInvoiceItem[];
  ptrPtsVersion: boolean;
  includeSummary: boolean;
  includeWatermark: boolean;
  subtotal: number;
  totalDiscount: number;
  gstPayable: number;
  grandTotal: number;
  totalQuantity: number;
  totalFreeQuantity: number;
  gstSummary: {
    5: { amount: number; sgst: number; cgst: number };
    12: { amount: number; sgst: number; cgst: number };
    18: { amount: number; sgst: number; cgst: number };
    28: { amount: number; sgst: number; cgst: number };
  };
};

const esc = (value: unknown) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const money = (value: number) => `₹${Number(value || 0).toFixed(2)}`;
const dateDisplay = (value: string) => {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}-${month}-${year}` : esc(value);
};

export function openInvoicePrintDocument(data: PrintableInvoice) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    window.alert("Please allow pop-ups to download the invoice PDF.");
    return;
  }

  const customer = data.customer;
  const itemRows = data.items
    .map(
      (item, index) => `
      <tr>
        <td class="center">${index + 1}</td>
        <td class="product">${esc(item.product).replace(/\r?\n/g, "<br>")}</td>
        <td>${esc(item.hsn)}</td>
        <td>${esc(item.batchNo)}</td>
        <td class="center">${esc(item.expiry)}</td>
        <td class="center">${esc(item.quantity)}</td>
        <td class="center">${esc(item.free)}</td>
        <td class="right">${esc(item.mrp)}</td>
        ${data.ptrPtsVersion ? `<td class="right">${Number(item.ptr || 0).toFixed(2)}</td>` : ""}
        <td class="right">${Number(item.rate || 0).toFixed(2)}</td>
        <td class="center">${Number(item.discount || 0)}%</td>
        <td class="right">${money(item.amount)}</td>
        <td class="center">${Number(item.gst || 0)}%</td>
        <td class="right">${money(item.sgstAmount)}</td>
        <td class="right">${money(item.cgstAmount)}</td>
        <td class="right">${money(item.total)}</td>
      </tr>`,
    )
    .join("");

  const gstRows = ([5, 12, 18, 28] as const)
    .map((rate) => {
      const row = data.gstSummary[rate];

      return `
        <tr>
          <td>GST ${rate}%</td>
          <td class="right">${money(row.amount)}</td>
          <td class="right">${money(row.sgst)}</td>
          <td class="right">${money(row.cgst)}</td>
          <td class="right">${money(row.sgst + row.cgst)}</td>
        </tr>`;
    })
    .join("");

  const summary = data.includeSummary
    ? `<aside class="summary">
        <h2>Transaction Summary</h2>
        <div class="summary-block"><b>AL HIRAJ PHARMA</b><hr>
          <div><b>Invoice No:</b> ${esc(data.invoiceNo || "—")}</div>
          <div><b>Date:</b> ${dateDisplay(data.invoiceDate)}</div>
        </div>
        <div class="summary-block">
          <h3>Customer Details</h3>
          <div><b>Name:</b> ${esc(customer.customerName || "—")}</div>
          <div><b>Phone:</b> ${esc(customer.phone || "—")}</div>
          <div><b>GSTIN:</b> ${esc(customer.gstin || "—")}</div>
          <div><b>Location:</b> ${esc([customer.city, customer.state, customer.pin].filter(Boolean).join(", ") || "—")}</div>
        </div>
        <div class="summary-block">
          <h3>Item Summary</h3>
          <div><b>Total Line Items:</b> ${data.items.filter((item) => item.product.trim()).length}</div>
          <div><b>Total Quantity:</b> ${data.totalQuantity}</div>
          <div><b>Total Free Quantity:</b> ${data.totalFreeQuantity}</div>
        </div>
        <div class="summary-block">
          <h3>Financial Summary</h3>
          <div class="pair"><span>Subtotal</span><b>${money(data.subtotal)}</b></div>
          <div class="pair"><span>Total Discount</span><b>${money(data.totalDiscount)}</b></div>
          <div class="pair"><span>GST Payable</span><b>${money(data.gstPayable)}</b></div>
          <hr><div class="pair total"><span>Net Total</span><b>${money(data.grandTotal)}</b></div>
        </div>
        <div class="summary-block">
          <h3>GST Breakdown</h3>
          <div class="pair"><span>Total SGST</span><b>${money(data.gstPayable / 2)}</b></div>
          <div class="pair"><span>Total CGST</span><b>${money(data.gstPayable / 2)}</b></div>
          <div class="pair total"><span>Total GST</span><b>${money(data.gstPayable)}</b></div>
        </div>
        <div class="amount-payable"><span>Amount Payable</span><b>${money(data.grandTotal)}</b></div>
        <div class="qr-wrap"><img src="${esc(`${window.location.origin}/upi-id.jpg`)}" alt="UPI QR Code"><small>Scan to Pay</small></div>
      </aside>`
    : "";

  const watermark = data.includeWatermark
    ? `<img class="watermark" src="${esc(`${window.location.origin}/watermark.png`)}" alt="" aria-hidden="true">`
    : "";

  const html = `<!doctype html>
  <html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Invoice ${esc(data.invoiceNo)}</title>
  <style>
    @page { size: A4 landscape; margin: 7mm; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; color: #111; }
    body { width: 100%; background: #fff; font-size: 8pt; }
    .page { width: 100%; display: flex; gap: 0; position: relative; }
    .main { width: ${data.includeSummary ? "82%" : "100%"}; min-width: 0; padding-right: 3mm; }
    .summary { width: 18%; min-width: 0; border-left: 1px dotted #777; padding-left: 3mm; font-size: 7pt; line-height: 1.25; overflow-wrap: anywhere; }
    .summary h2 { font-size: 10pt; color: #38934a; margin: 0 0 3mm; padding-bottom: 1.5mm; border-bottom: 1px solid #111; }
    .summary h3 { font-size: 7.5pt; margin: 0 0 1mm; }
    .summary-block { margin-bottom: 2.5mm; }
    .summary-block > div { margin: 0 0 .6mm; }
    .pair { display: flex; justify-content: space-between; gap: 2mm; }
    .pair b { white-space: nowrap; }
    .total { border-top: 1px solid #777; padding-top: 1mm; margin-top: 1mm; font-weight: bold; }
    .amount-payable { display: flex; justify-content: space-between; gap: 2mm; border-top: 1px solid #111; padding-top: 2mm; font-size: 8pt; font-weight: bold; }
    .qr-wrap { margin-top: 4mm; padding-top: 2mm; border-top: 1px dotted #999; display: flex; flex-direction: column; align-items: center; }
    .qr-wrap img { width: 25mm; height: 25mm; object-fit: contain; }
    .qr-wrap small { margin-top: 1mm; }
    .brand { text-align: center; color: #38934a; font-size: 13pt; font-weight: bold; line-height: 1.1; }
    .meta { display: flex; justify-content: space-between; gap: 4mm; margin: 2mm 0; }
    .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 2mm; margin-bottom: 3mm; }
    .party { border: .25mm solid #aaa; padding: 2mm; min-width: 0; line-height: 1.3; overflow-wrap: anywhere; }
    .party h3 { font-size: 9pt; margin: 0 0 1.5mm; }
    .party p { margin: 0 0 .7mm; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: .25mm solid #333; padding: 1.1mm .7mm; vertical-align: middle; overflow-wrap: anywhere; min-width: 0; }
    .main > table { width: 100%; }
    .main > table th, .main > table td { min-width: 0; }
    .main > table td.product { white-space: pre-wrap; overflow-wrap: anywhere; word-break: normal; }
    th { background: #f0f0f0; text-align: center; font-size: 7pt; }
    td { font-size: 7pt; }
    .center { text-align: center; }
    .right { text-align: right; }
    .product { text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; word-break: normal; }
    .bottom { display: grid; grid-template-columns: 1.1fr 1fr; gap: 3mm; margin-top: 3mm; align-items: stretch; }
    .box { border: .25mm solid #333; padding: 2mm; min-width: 0; }
    .gst-table { width: 100%; table-layout: fixed; }
    .gst-table th, .gst-table td { padding: 1mm .6mm; font-size: 6.5pt; white-space: nowrap; }
    .gst-table th:first-child, .gst-table td:first-child { width: 23%; }
    .gst-table th:not(:first-child), .gst-table td:not(:first-child) { width: 19.25%; }
    .box h3 { margin: 0 0 1.5mm; font-size: 8pt; }
    .box p { margin: 0 0 1mm; font-size: 7pt; }
    .totals .pair { margin-bottom: 1.5mm; }
    .totals .grand { font-weight: bold; border-top: .25mm solid #333; padding-top: 1.5mm; }
    .footer { display: grid; grid-template-columns: 2fr 1.5fr .8fr 1fr; gap: 2mm; margin-top: 3mm; }
    .footer .box { min-height: 19mm; }
    .footer img { max-width: 100%; }
    .signature { display: flex; align-items: flex-end; justify-content: center; text-align: center; font-weight: bold; }
    /* Image watermark: visible when enabled, behind invoice content. */
    .watermark {
      position: fixed;
      z-index: 0;
      top: 50%;
      left: 50%;
      width: 105mm;
      height: 105mm;
      object-fit: contain;
      opacity: 0.10;
      transform: translate(-50%, -50%);
      pointer-events: none;
      user-select: none;
    }

    .main,
    .summary {
      position: relative;
      z-index: 1;
    }
    tr { break-inside: avoid; page-break-inside: avoid; }
    thead { display: table-header-group; }
    .small { font-size: 6.5pt; }
    @media screen { body { padding: 8px; } .page { max-width: 283mm; margin: auto; } }
  </style></head><body>
  <div class="page">${watermark}<main class="main">
    <div class="brand">GST INVOICE CREDIT</div>
    <div class="meta"><span><b>Invoice No:</b> ${esc(data.invoiceNo || "—")}</span><span><b>Invoice Date:</b> ${dateDisplay(data.invoiceDate)}</span></div>
    <div class="parties">
      <section class="party"><h3>BILLED BY</h3><p><b>AL HIRAJ DISTRIBUTOR</b></p><p>ADDRESS: 16, NEXT TO MASJID AL-JABBAR, MEDARAHALLI, BANGALORE, KARNATAKA - 560090</p><p>PHONE: +91 81190 29977</p><p>DL NO: KA-B20-253091, KA-B21-253092</p><p>GSTIN: 29GBHPS2824E1ZE</p><p>MSME: KA-03-0157339</p><p>MAIL: alhirajpharmaceuticals@gmail.com</p></section>
      <section class="party"><h3>BILLED TO</h3><p><b>${esc(customer.customerName)}</b></p><p>ADDRESS: ${esc(customer.address)}</p><p>CITY: ${esc(customer.city)}</p><p>STATE: ${esc(customer.state)}</p><p>PIN: ${esc(customer.pin)}</p><p>PHONE: ${esc(customer.phone)}</p><p>D.L. NO: ${esc(customer.dlNo)}</p><p>GSTIN: ${esc(customer.gstin)}</p></section>
    </div>
    <table><colgroup>
      <col style="width:4%"><col style="width:19%"><col style="width:7%"><col style="width:7%"><col style="width:6%"><col style="width:4%"><col style="width:4%"><col style="width:5%">${data.ptrPtsVersion ? '<col style="width:5%">' : ""}<col style="width:5%"><col style="width:4%"><col style="width:7%"><col style="width:4%"><col style="width:6%"><col style="width:6%"><col style="width:7%">
    </colgroup><thead><tr><th>Sl No.</th><th>Product</th><th>HSN</th><th>Batch</th><th>Expiry</th><th>Qty</th><th>Free</th><th>MRP</th>${data.ptrPtsVersion ? "<th>PTR</th>" : ""}<th>${data.ptrPtsVersion ? "PTS" : "Rate"}</th><th>Dis%</th><th>Amount</th><th>GST</th><th>SGST</th><th>CGST</th><th>Total</th></tr></thead>
    <tbody>${itemRows || `<tr><td colspan="${data.ptrPtsVersion ? 16 : 15}" class="center">No products added</td></tr>`}</tbody>
    <tfoot><tr><td colspan="${data.ptrPtsVersion ? 15 : 14}" class="right"><b>GRAND TOTAL</b></td><td class="right"><b>${money(data.grandTotal)}</b></td></tr></tfoot></table>
    <div class="bottom">
      <section class="box"><h3>GST SUMMARY</h3><table class="gst-table"><thead><tr><th>CLASS</th><th>SUB TOTAL</th><th>SGST</th><th>CGST</th><th>TOTAL</th></tr></thead><tbody>${gstRows}</tbody></table></section>
      <section class="box totals"><div class="pair"><span>SUB TOTAL</span><b>${money(data.subtotal)}</b></div><div class="pair"><span>GST PAYABLE</span><b>${money(data.gstPayable)}</b></div><div class="pair"><span>NET TOTAL</span><b>${money(data.grandTotal)}</b></div><div class="pair grand"><span>GRAND TOTAL</span><b>${money(data.grandTotal)}</b></div></section>
    </div>
    <div class="footer">
      <section class="box"><h3>TERMS &amp; CONDITIONS</h3><p>GOODS ONCE SOLD WILL NOT BE TAKEN BACK OR EXCHANGED.</p><p>ALL DISPUTES ARE SUBJECTED TO JURISDICTION ONLY.</p><p>BILLS NOT PAID BY DUE DATE WILL ATTRACT 24% INTEREST.</p></section>
      <section class="box"><h3>BANK DETAILS</h3><p><b>Name:</b> AL HIRAJ DISTRIBUTOR</p><p><b>Bank:</b> Bank of Baroda</p><p><b>Account:</b> 67130200001579</p><p><b>IFSC:</b> BARB0VJCHIK</p></section>
      <section class="box center"><img src="${esc(`${window.location.origin}/upi-id.jpg`)}" alt="UPI QR" style="width:20mm;height:20mm;object-fit:contain"></section>
      <section class="box signature">AUTHORIZED SIGNATURE</section>
    </div>
  </main>${summary}</div>
  <script>
    const images = Array.from(document.images);
    Promise.all(images.map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = resolve; img.onerror = resolve; }))).then(() => {
      setTimeout(() => { window.focus(); window.print(); }, 250);
    });
    window.onafterprint = () => { window.close(); };
  </script></body></html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
