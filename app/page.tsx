"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { openInvoicePrintDocument } from "./invoice/printInvoice";

type InvoiceItem = {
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
};

const thClass =
  "border border-gray-500 bg-gray-100 px-1 py-[3px] text-center text-[12px] font-bold";

const tdClass = "border border-gray-500 px-1 py-[3px] text-center text-[12px]";

const inputClass =
  "w-full border-none bg-transparent px-[3px] py-[2px] text-[12px] outline-none";

// Keep this component outside Home so inputs don't remount on every keystroke.
const CellInput = ({
  value,
  onChange,
  type = "text",
}: {
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
}) => (
  <input
    className={inputClass}
    type={type}
    value={value}
    onChange={(e) => onChange(e.target.value)}
  />
);

export default function Home() {
  const [invoiceNo, setInvoiceNo] = useState("");

  const [includeSummary, setIncludeSummary] = useState(true);

  const [includeWatermark, setIncludeWatermark] = useState(true);

  const [invoiceDate, setInvoiceDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [ptrPtsVersion, setPtrPtsVersion] = useState(false);

  const [customer, setCustomer] = useState({
    customerName: "",
    address: "",
    city: "",
    state: "",
    pin: "",
    phone: "",
    dlNo: "",
    gstin: "",
  });

  const updateCustomer = (field: keyof typeof customer, value: string) => {
    setCustomer((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const [items, setItems] = useState<InvoiceItem[]>([
    {
      product: "",
      hsn: "",
      batchNo: "",
      expiry: "",
      quantity: 1,
      free: "",
      mrp: "",
      ptr: 0,
      rate: 1,
      discount: 0,
      gst: 18,
    },
  ]);

  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem("invoice-data");

    if (!stored) return;

    try {
      const data = JSON.parse(stored);

      setInvoiceNo(data.invoiceNo || "");

      setInvoiceDate(
        data.invoiceDate ?? new Date().toISOString().split("T")[0],
      );

      setIncludeSummary(data.includeSummary ?? true);
      setIncludeWatermark(data.includeWatermark ?? true);
      setPtrPtsVersion(data.ptrPtsVersion ?? false);

      if (data.customer) {
        setCustomer(data.customer);
      }

      if (Array.isArray(data.items) && data.items.length > 0) {
        setItems(data.items);
      }

      localStorage.removeItem("invoice-data");
    } catch (err) {
      console.error("Failed to load invoice", err);
    }
  }, []);

  const updateItem = (
    index: number,
    field: keyof InvoiceItem,
    value: string | number,
  ) => {
    setItems((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const addRow = () => {
    const lastItem = items[items.length - 1];

    setItems([
      ...items,
      {
        product: "",
        hsn: lastItem?.hsn ?? "",
        batchNo: "",
        expiry: "",
        quantity: 1,
        free: "",
        mrp: "",
        ptr: lastItem?.ptr ?? 0,
        rate: 1,
        discount: 0,
        gst: lastItem?.gst ?? 18,
      },
    ]);
  };

  const removeRow = (index: number) => {
    setItems((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
  };

  const calculateRow = (item: InvoiceItem) => {
    const amount = item.quantity * item.rate;

    const cgst = (item.gst / 2 / 100) * amount;

    const sgst = (item.gst / 2 / 100) * amount;

    const totalBeforeDiscount = amount + cgst + sgst;

    const discountAmount = (item.discount / 100) * totalBeforeDiscount;

    const total = totalBeforeDiscount - discountAmount;

    return {
      amount,
      sgst,
      cgst,
      total,
    };
  };

  const grandTotal = items.reduce(
    (sum, item) => sum + calculateRow(item).total,
    0,
  );

  const gstSummary = {
    5: { amount: 0, sgst: 0, cgst: 0 },
    12: { amount: 0, sgst: 0, cgst: 0 },
    18: { amount: 0, sgst: 0, cgst: 0 },
    28: { amount: 0, sgst: 0, cgst: 0 },
  };

  items.forEach((item) => {
    const row = calculateRow(item);

    const gst = item.gst as 5 | 12 | 18 | 28;

    if (gstSummary[gst]) {
      gstSummary[gst].amount += row.amount;

      gstSummary[gst].sgst += row.sgst;

      gstSummary[gst].cgst += row.cgst;
    }
  });

  const downloadInvoice = () => {
    const printableItems = items.map((item) => {
      const row = calculateRow(item);
      return {
        ...item,
        amount: row.amount,
        sgstAmount: row.sgst,
        cgstAmount: row.cgst,
        total: row.total,
      };
    });

    const subtotal = items.reduce(
      (sum, item) => sum + calculateRow(item).amount,
      0,
    );

    const totalDiscount = items.reduce((sum, item) => {
      const row = calculateRow(item);
      return sum + ((row.amount + row.cgst + row.sgst) * item.discount) / 100;
    }, 0);

    const gstPayable = items.reduce(
      (sum, item) => sum + calculateRow(item).sgst + calculateRow(item).cgst,
      0,
    );

    openInvoicePrintDocument({
      invoiceNo,
      invoiceDate,
      customer,
      items: printableItems,
      ptrPtsVersion,
      includeSummary,
      includeWatermark,
      subtotal,
      totalDiscount,
      gstPayable,
      grandTotal,
      totalQuantity: items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
      totalFreeQuantity: items.reduce((sum, item) => sum + (Number(item.free) || 0), 0),
      gstSummary,
    });
  };

  return (
    <div
      className={`flex min-h-screen w-full ${
        includeSummary ? "" : "no-summary"
      }`}>
      <div
        className={`relative flex-1 overflow-x-auto bg-white p-2 ${
          includeWatermark ? "with-watermark" : ""
        }`}>
        <div id="logo">
          <b>GST INVOICE</b>
        </div>

        <div id="logo">
          <b>CREDIT</b>
        </div>

        <div className="flex justify-between gap-2 my-1.5">
          <div className="flex items-center gap-1 text-[12px]">
            <label>Invoice No:</label>

            <input
              type="text"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
              className="px-[5px] py-[3px] text-[12px] border border-gray-300 rounded-sm outline-none focus:border-green-500"
            />
          </div>

          <div className="flex items-center gap-1 text-[12px]">
            <label>Invoice Date:</label>

            <input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="px-[5px] py-[3px] text-[12px] border border-gray-300 rounded-sm outline-none focus:border-green-500"
            />
          </div>
        </div>

        <div className="mb-2 flex gap-2 max-[900px]:flex-col print:grid print:grid-cols-2 print:gap-1 print:items-stretch">
          {/* Billed By */}
          <div className="min-w-0 flex-1 border border-gray-300 bg-transparent p-2 text-[12px] print:w-auto">
            <h3 className="mb-1.5 text-[14px] font-bold">BILLED BY</h3>

            <p className="mb-0.5 leading-[1.35]">
              <strong>AL HIRAJ DISTRIBUTOR</strong>
            </p>

            <p className="mb-0.5 leading-[1.35]">
              ADDRESS: 16, NEXT TO MASJID AL-JABBAR, MEDARAHALLI, BANGALORE,
              KARNATAKA - 560090
            </p>

            <p className="mb-0.5 leading-[1.35]">PHONE: +91 81190 29977</p>

            <p className="mb-0.5 leading-[1.35]">
              DL NO: KA-B20-253091, KA-B21-253092
            </p>

            <p className="mb-0.5 leading-[1.35]">GSTIN: 29GBHPS2824E1ZE</p>

            <p className="mb-0.5 leading-[1.35]">MSME: KA-03-0157339</p>

            <p className="leading-[1.35]">
              MAIL: alhirajpharmaceuticals@gmail.com
            </p>
          </div>

          {/* Billed To */}
          <div className="flex min-w-0 flex-1 flex-col border border-gray-300 bg-transparent p-2 text-[12px] print:w-auto">
            <h3 className="mb-1.5 text-[14px] font-bold">BILLED TO</h3>

            <div className="mb-0.5 flex items-center leading-[1.35]">
              <input
                className="flex-1 border-none bg-transparent p-0 text-[12px] font-bold uppercase outline-none"
                value={customer.customerName}
                onChange={(e) => updateCustomer("customerName", e.target.value)}
              />
            </div>

            <div className="mb-0.5 flex items-center leading-[1.35]">
              <span className="mr-1 shrink-0">ADDRESS:</span>
              <input
                className="flex-1 border-none bg-transparent p-0 text-[12px] outline-none"
                value={customer.address}
                onChange={(e) => updateCustomer("address", e.target.value)}
              />
            </div>

            <div className="mb-0.5 flex items-center leading-[1.35]">
              <span className="mr-1 shrink-0">CITY:</span>
              <input
                className="flex-1 border-none bg-transparent p-0 text-[12px] outline-none"
                value={customer.city}
                onChange={(e) => updateCustomer("city", e.target.value)}
              />
            </div>

            <div className="mb-0.5 flex items-center leading-[1.35]">
              <span className="mr-1 shrink-0">STATE:</span>
              <input
                className="flex-1 border-none bg-transparent p-0 text-[12px] outline-none"
                value={customer.state}
                onChange={(e) => updateCustomer("state", e.target.value)}
              />
            </div>

            <div className="mb-0.5 flex items-center leading-[1.35]">
              <span className="mr-1 shrink-0">PIN:</span>
              <input
                className="flex-1 border-none bg-transparent p-0 text-[12px] outline-none"
                value={customer.pin}
                onChange={(e) => updateCustomer("pin", e.target.value)}
              />
            </div>

            <div className="mb-0.5 flex items-center leading-[1.35]">
              <span className="mr-1 shrink-0">PHONE:</span>
              <input
                className="flex-1 border-none bg-transparent p-0 text-[12px] outline-none"
                value={customer.phone}
                onChange={(e) => updateCustomer("phone", e.target.value)}
              />
            </div>

            <div className="mb-0.5 flex items-center leading-[1.35]">
              <span className="mr-1 shrink-0">D.L. No:</span>
              <input
                className="flex-1 border-none bg-transparent p-0 text-[12px] outline-none"
                value={customer.dlNo}
                onChange={(e) => updateCustomer("dlNo", e.target.value)}
              />
            </div>

            <div className="flex items-center leading-[1.35]">
              <span className="mr-1 shrink-0">GSTIN:</span>
              <input
                className="flex-1 border-none bg-transparent p-0 text-[12px] outline-none"
                value={customer.gstin}
                onChange={(e) => updateCustomer("gstin", e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="invoice-table-wrap overflow-x-auto">
          <table className="invoice-items-table w-full min-w-[1000px] table-fixed border-collapse print:min-w-full">
            <thead>
              <tr>
                <th
                  className={`${thClass} w-[42px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  Sl No.
                </th>

                <th
                  className={`${thClass} product-column print:border-black print:px-[3px] print:py-[2px] print:text-[9px]`}>
                  Product
                </th>

                <th
                  className={`${thClass} w-[90px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  HSN
                </th>

                <th
                  className={`${thClass} w-[90px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  Batch
                </th>

                <th
                  className={`${thClass} w-[78px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  Expiry
                </th>

                <th
                  className={`${thClass} w-[48px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  Qty
                </th>

                <th
                  className={`${thClass} w-[55px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  Free
                </th>

                <th
                  className={`${thClass} w-[58px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  MRP
                </th>

                {ptrPtsVersion && (
                  <th
                    className={`${thClass} w-[58px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                    PTR
                  </th>
                )}

                <th
                  className={`${thClass} w-[58px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  {ptrPtsVersion ? "PTS" : "Rate"}
                </th>

                <th
                  className={`${thClass} w-[48px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  Dis%
                </th>

                <th
                  className={`${thClass} print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  Amount
                </th>

                <th
                  className={`${thClass} w-[48px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  GST
                </th>

                <th
                  className={`${thClass} w-[55px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  SGST
                </th>

                <th
                  className={`${thClass} w-[55px] print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  CGST
                </th>

                <th
                  className={`${thClass} print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`}>
                  Total
                </th>
              </tr>
            </thead>

            <tbody>
              {items.map((item, index) => {
                const row = calculateRow(item);

                const printTd = `${tdClass} print:border-black print:px-[3px] print:py-[2px] print:text-[11px]`;

                return (
                  <tr key={index}>
                    <td className={printTd}>
                      <div className="flex flex-col items-center gap-1">
                        <span>{index + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeRow(index)}
                          className="rounded bg-rose-500 px-1.5 py-0.5 text-[10px] font-medium text-white transition hover:bg-rose-600 print:hidden"
                          aria-label={`Remove ${item.product || `row ${index + 1}`}`}
                        >
                          Remove
                        </button>
                      </div>
                    </td>

                    <td className={`${printTd} product-column`}>
                      <textarea
                        rows={Math.max(2, Math.ceil(item.product.length / 24))}
                        value={item.product}
                        onChange={(e) =>
                          updateItem(index, "product", e.target.value)
                        }
                        className="product-entry w-full min-w-0 resize-none overflow-hidden whitespace-pre-wrap break-words border-none bg-transparent px-[3px] py-[2px] text-center text-[12px] leading-tight outline-none"
                      />
                      <div className="product-print">
                        {item.product}
                      </div>
                    </td>

                    <td className={printTd}>
                      <CellInput
                        value={item.hsn}
                        onChange={(v) => updateItem(index, "hsn", v)}
                      />
                    </td>

                    <td className={printTd}>
                      <CellInput
                        value={item.batchNo}
                        onChange={(v) => updateItem(index, "batchNo", v)}
                      />
                    </td>

                    <td className={printTd}>
                      <CellInput
                        value={item.expiry}
                        onChange={(v) => updateItem(index, "expiry", v)}
                      />
                    </td>

                    <td className={printTd}>
                      <CellInput
                        type="number"
                        value={item.quantity}
                        onChange={(v) =>
                          updateItem(index, "quantity", Number(v))
                        }
                      />
                    </td>

                    <td className={printTd}>
                      <CellInput
                        value={item.free}
                        onChange={(v) => updateItem(index, "free", v)}
                      />
                    </td>

                    <td className={printTd}>
                      <CellInput
                        value={item.mrp}
                        onChange={(v) => updateItem(index, "mrp", v)}
                      />
                    </td>

                    {ptrPtsVersion && (
                      <td className={printTd}>
                        <CellInput
                          type="number"
                          value={item.ptr}
                          onChange={(v) => updateItem(index, "ptr", Number(v))}
                        />
                      </td>
                    )}

                    <td className={printTd}>
                      <CellInput
                        type="number"
                        value={item.rate}
                        onChange={(v) => updateItem(index, "rate", Number(v))}
                      />
                    </td>

                    <td className={printTd}>
                      <CellInput
                        type="number"
                        value={item.discount}
                        onChange={(v) =>
                          updateItem(index, "discount", Number(v))
                        }
                      />
                    </td>

                    <td className={printTd}>{row.amount.toFixed(2)}</td>

                    <td className={printTd}>
                      <CellInput
                        type="number"
                        value={item.gst}
                        onChange={(v) => updateItem(index, "gst", Number(v))}
                      />
                    </td>

                    <td className={printTd}>{row.sgst.toFixed(2)}</td>

                    <td className={printTd}>{row.cgst.toFixed(2)}</td>

                    <td className={printTd}>{row.total.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot>
              <tr>
                <td
                  colSpan={14 + (ptrPtsVersion ? 1 : 0)}
                  className="border border-gray-500 bg-gray-50 px-1 py-[3px] text-right text-[12px] font-bold print:border-black print:px-[3px] print:py-[2px] print:text-[11px]">
                  Grand Total
                </td>

                <td className="border border-gray-500 bg-gray-50 px-1 py-[3px] text-center text-[12px] font-bold print:border-black print:px-[3px] print:py-[2px] print:text-[11px]">
                  {grandTotal.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <br />

        <div className="my-2 flex items-center justify-between gap-3 rounded-md border border-gray-300 bg-gray-50 p-3 print:hidden">
          <div className="flex flex-wrap gap-2 max-md:w-full">
            {/* Add New Line */}
            <button
              onClick={addRow}
              className="rounded bg-green-600 px-3 py-2 text-[12px] font-medium text-white transition hover:bg-green-700">
              Add New Line
            </button>

            {/* Download Invoice */}
            <button
              onClick={downloadInvoice}
              className="rounded bg-green-600 px-3 py-2 text-[12px] font-medium text-white transition hover:bg-green-700">
              Download Invoice
            </button>

            {/* New Invoice */}
            <button
              onClick={() => router.push("/mobile")}
              className="rounded bg-green-600 px-3 py-2 text-[12px] font-medium text-white transition hover:bg-green-700">
              New Invoice
            </button>

            {/* Mobile View */}
            <button
              onClick={() => router.push("/mobile")}
              className="rounded bg-slate-700 px-3 py-2 text-[12px] font-medium text-white transition hover:bg-slate-800">
              Mobile View
            </button>

            {/* Include Summary Toggle */}
            <button
              onClick={() => setIncludeSummary((prev) => !prev)}
              className={`rounded px-3 py-2 text-[12px] font-medium text-white transition ${
                includeSummary
                  ? "bg-blue-600 hover:bg-blue-700"
                  : "bg-gray-500 hover:bg-gray-600"
              }`}>
              Summary: {includeSummary ? "ON" : "OFF"}
            </button>

            {/* Include Watermark Toggle */}
            <button
              onClick={() => setIncludeWatermark((prev) => !prev)}
              className={`rounded px-3 py-2 text-[12px] font-medium text-white transition ${
                includeWatermark
                  ? "bg-purple-600 hover:bg-purple-700"
                  : "bg-gray-500 hover:bg-gray-600"
              }`}>
              Watermark: {includeWatermark ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        <div className="mt-2 grid w-full grid-cols-2 gap-1 max-[900px]:grid-cols-1 print:grid-cols-2 print:gap-[2px]">
          {/* GST Summary */}
          <div className="mt-0 overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th
                    className={`${thClass} print:border-black print:text-[11px] print:px-[3px] print:py-[2px]`}>
                    CLASS
                  </th>
                  <th
                    className={`${thClass} print:border-black print:text-[11px] print:px-[3px] print:py-[2px]`}>
                    SUB TOTAL
                  </th>
                  <th
                    className={`${thClass} print:border-black print:text-[11px] print:px-[3px] print:py-[2px]`}>
                    SGST
                  </th>
                  <th
                    className={`${thClass} print:border-black print:text-[11px] print:px-[3px] print:py-[2px]`}>
                    CGST
                  </th>
                  <th
                    className={`${thClass} print:border-black print:text-[11px] print:px-[3px] print:py-[2px]`}>
                    TOTAL
                  </th>
                </tr>
              </thead>

              <tbody>
                {[5, 12, 18, 28].map((gst) => (
                  <tr key={gst}>
                    <td
                      className={`${tdClass} print:border-black print:text-[11px] print:px-[3px] print:py-[2px]`}>
                      GST {gst}%
                    </td>

                    <td
                      className={`${tdClass} print:border-black print:text-[11px] print:px-[3px] print:py-[2px]`}>
                      {gstSummary[gst as 5 | 12 | 18 | 28].amount.toFixed(2)}
                    </td>

                    <td
                      className={`${tdClass} print:border-black print:text-[11px] print:px-[3px] print:py-[2px]`}>
                      {gstSummary[gst as 5 | 12 | 18 | 28].sgst.toFixed(2)}
                    </td>

                    <td
                      className={`${tdClass} print:border-black print:text-[11px] print:px-[3px] print:py-[2px]`}>
                      {gstSummary[gst as 5 | 12 | 18 | 28].cgst.toFixed(2)}
                    </td>

                    <td
                      className={`${tdClass} print:border-black print:text-[11px] print:px-[3px] print:py-[2px]`}>
                      {(
                        gstSummary[gst as 5 | 12 | 18 | 28].sgst +
                        gstSummary[gst as 5 | 12 | 18 | 28].cgst
                      ).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex flex-col justify-center border border-gray-500 bg-transparent p-2 text-[12px] print:border-black print:p-2 print:text-[12px]">
            <div className="mb-1.5 flex justify-between">
              <span>SUB TOTAL</span>
              <span>
                ₹
                {items
                  .reduce((sum, item) => sum + calculateRow(item).amount, 0)
                  .toFixed(2)}
              </span>
            </div>

            <div className="mb-1.5 flex justify-between">
              <span>GST PAYABLE</span>
              <span>
                ₹
                {items
                  .reduce(
                    (sum, item) =>
                      sum + calculateRow(item).sgst + calculateRow(item).cgst,
                    0,
                  )
                  .toFixed(2)}
              </span>
            </div>

            <div className="mb-1.5 flex justify-between">
              <span>NET TOTAL</span>
              <span>₹{grandTotal.toFixed(2)}</span>
            </div>

            <div className="flex justify-between font-bold">
              <span>GRAND TOTAL</span>
              <span>₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="mt-[3px] grid w-full grid-cols-[2.2fr_1.5fr_0.9fr_1.2fr] gap-[3px] max-[900px]:grid-cols-1 print:grid-cols-[2fr_1.4fr_0.8fr_1fr] print:gap-[2px]">
          {/* Terms */}
          <div className="overflow-hidden border border-gray-500 bg-transparent px-[6px] py-[5px] text-[10px] leading-[1.25] print:border-black print:p-1 print:text-[9px]">
            <h4 className="mb-1 text-[11px] font-bold uppercase print:mb-[3px] print:text-[10px]">
              Terms & Conditions
            </h4>

            <p className="my-[2px] leading-[1.2] print:my-[1px] print:leading-[1.15]">
              GOODS ONCE SOLD WILL NOT BE TAKEN BACK OR EXCHANGED.
            </p>

            <p className="my-[2px] leading-[1.2] print:my-[1px] print:leading-[1.15]">
              ALL DISPUTES ARE SUBJECTED TO JURISDICTION ONLY.
            </p>

            <p className="my-[2px] leading-[1.2] print:my-[1px] print:leading-[1.15]">
              BILLS NOT PAID BY DUE DATE WILL ATTRACT 24% INTEREST.
            </p>
          </div>

          {/* Bank */}
          <div className="overflow-hidden border border-gray-500 bg-transparent px-[6px] py-[5px] text-[10px] print:border-black print:p-1 print:text-[9px]">
            <h4 className="mb-1 text-[11px] font-bold uppercase print:mb-[3px] print:text-[10px]">
              Bank Details
            </h4>

            <p className="my-[2px] leading-[1.2] print:my-[1px] print:leading-[1.15]">
              <strong>Name:</strong> AL HIRAJ DISTRIBUTOR
            </p>

            <p className="my-[2px] leading-[1.2] print:my-[1px] print:leading-[1.15]">
              <strong>Bank:</strong> Bank of Baroda
            </p>

            <p className="my-[2px] leading-[1.2] print:my-[1px] print:leading-[1.15]">
              <strong>Account:</strong> 67130200001579
            </p>

            <p className="my-[2px] leading-[1.2] print:my-[1px] print:leading-[1.15]">
              <strong>IFSC:</strong> BARB0VJCHIK
            </p>
          </div>

          {/* QR */}
          <div className="flex items-center justify-center overflow-hidden border border-gray-500 bg-transparent px-[6px] py-[5px] print:border-black print:p-1">
            <img
              src="/upi-id.jpg"
              alt="QR"
              className="h-[75px] w-[75px] object-contain print:h-[65px] print:w-[65px]"
            />
          </div>

          {/* Signature */}
          <div className="flex min-h-[85px] items-end justify-center overflow-hidden border border-gray-500 bg-transparent px-[6px] py-[5px] print:min-h-[72px] print:border-black print:p-1">
            <div className="w-full text-center">
              <h4 className="mb-0 text-[11px] font-bold uppercase print:text-[10px]">
                Authorized Signature
              </h4>
            </div>
          </div>
        </div>
      </div>

      <div
        className={`transaction-summary border-l border-dotted border-gray-400 uppercase ${
          includeSummary ? "show-summary" : "hide-summary"
        }`}>
        {/* Header */}
        <h3 className="mb-3 tracking-wide">TRANSACTION SUMMARY</h3>

        {/* Invoice Information */}
        <div className="summary-section space-y-1.5 mb-3 leading-relaxed">
          <p>
            <strong>AL HIRAJ PHARMA</strong>
          </p>
          <hr />

          <p>
            <strong>INVOICE NO:</strong> {invoiceNo || "—"}
          </p>

          <p>
            <strong>DATE:</strong>{" "}
            {invoiceDate
              ? new Date(invoiceDate + "T00:00:00").toLocaleDateString("en-GB")
              : "—"}
          </p>
        </div>

        {/* Customer Information */}
        <div className="summary-section space-y-1.5 mb-3 leading-relaxed">
          <p>
            <strong>CUSTOMER DETAILS</strong>
          </p>

          <p>
            <strong>NAME:</strong> {customer.customerName || "—"}
          </p>

          <p>
            <strong>PHONE:</strong> {customer.phone || "—"}
          </p>

          <p>
            <strong>GSTIN:</strong> {customer.gstin || "—"}
          </p>

          <p>
            <strong>LOCATION:</strong>{" "}
            {[customer.city, customer.state, customer.pin]
              .filter(Boolean)
              .join(", ") || "—"}
          </p>
        </div>

        <hr className="my-3" />

        {/* Item Statistics */}
        <div className="summary-section space-y-1.5 mb-3 leading-relaxed">
          <p>
            <strong>TOTAL LINE ITEMS:</strong>{" "}
            {items.filter((item) => item.product.trim() !== "").length}
          </p>

          <p>
            <strong>TOTAL QUANTITY:</strong>{" "}
            {items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)}
          </p>

          <p>
            <strong>TOTAL FREE QUANTITY:</strong>{" "}
            {items.reduce((sum, item) => sum + (Number(item.free) || 0), 0)}
          </p>
        </div>

        {/* Financial Summary */}
        <div className="summary-section space-y-1.5 mb-3 leading-relaxed">
          <p>
            <strong>SUBTOTAL:</strong> ₹
            {items
              .reduce((sum, item) => sum + calculateRow(item).amount, 0)
              .toFixed(2)}
          </p>

          <p>
            <strong>TOTAL DISCOUNT:</strong> ₹
            {items
              .reduce((sum, item) => {
                const row = calculateRow(item);
                const discountAmount =
                  ((row.amount + row.cgst + row.sgst) * item.discount) / 100;
                return sum + discountAmount;
              }, 0)
              .toFixed(2)}
          </p>

          <p>
            <strong>GST PAYABLE:</strong> ₹
            {items
              .reduce(
                (sum, item) =>
                  sum + calculateRow(item).sgst + calculateRow(item).cgst,
                0,
              )
              .toFixed(2)}
          </p>

          <hr className="my-2" />

          <h2 className="pt-1">
            <strong>NET TOTAL:</strong> ₹{grandTotal.toFixed(2)}
          </h2>
        </div>

        {/* GST Breakdown */}
        <div className="summary-section mt-3 border-t border-dotted border-gray-500 pt-3">
          <h4 className="mb-2 font-bold tracking-wide">GST BREAKDOWN</h4>

          {(() => {
            const totalSGST = items.reduce(
              (sum, item) => sum + calculateRow(item).sgst,
              0,
            );

            const totalCGST = items.reduce(
              (sum, item) => sum + calculateRow(item).cgst,
              0,
            );

            const totalGST = totalSGST + totalCGST;

            return (
              <table className="w-full border-collapse text-[11px]">
                <tbody>
                  <tr>
                    <td className="py-1">TOTAL SGST</td>
                    <td className="py-1 text-right">₹{totalSGST.toFixed(2)}</td>
                  </tr>

                  <tr>
                    <td className="py-1">TOTAL CGST</td>
                    <td className="py-1 text-right">₹{totalCGST.toFixed(2)}</td>
                  </tr>

                  <tr className="border-t border-gray-300 font-bold">
                    <td className="py-1.5">TOTAL GST</td>
                    <td className="py-1.5 text-right">
                      ₹{totalGST.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            );
          })()}
        </div>

        {/* Amount Payable */}
        <div className="summary-total mt-3 border-t border-gray-400 pt-3">
          <span>AMOUNT PAYABLE: </span>
          <strong>₹{grandTotal.toFixed(2)}</strong>
        </div>

        {/* QR Code */}
        <div className="mt-4 flex justify-center border-t border-dotted border-gray-400 pt-4">
          <img
            src="/upi-id.jpg"
            alt="UPI Payment QR Code"
            className="h-[110px] w-[110px] object-contain"
          />
        </div>

        {/* Final Amount */}
        <div className="summary-total mt-3 flex items-center justify-center gap-1">
          <span>TOTAL PAYABLE AMOUNT:</span>
          <strong>₹{grandTotal.toFixed(2)}</strong>
        </div>
      </div>
    </div>
  );
}
