# Al Hiraj GST Invoice Generator

A lightweight, browser-based GST invoice generator for Al Hiraj Distributor. Create invoices, add pharmaceutical product line items, calculate GST and discounts, and print or save invoices as PDFs.

## Features

- **Invoice entry:** Invoice number, date, customer details, and product line items.
- **Customer autofill:** Previously entered customers are saved locally and can be filled in again by entering their name.
- **Product details:** Product name, HSN, batch number, expiry, quantity, free quantity, MRP, PTR, rate/PTS, discount, and GST.
- **PTR/PTS mode:** Switch the invoice table between the standard Rate column and the PTR/PTS version.
- **GST calculations:** Calculates item amounts, CGST, SGST, discounts, row totals, grand total, and GST-rate-wise summary.
- **Editable invoice:** Details can be edited directly on the generated invoice page, including table entries.
- **Invoice options:** Toggle the transaction summary and watermark on or off.
- **Print/PDF:** Uses a print-optimized layout for printing or saving as PDF from the browser.
- **PWA support:** The app includes a web app manifest and installation support where the browser supports it.
- **Local storage:** Invoice transfer and saved customer data are stored in the browser; no backend/database is required.

## Pages

| Route      | Description                                                                                                                                   |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`        | Enter invoice details, customer information, and product items. Configure summary, watermark, and PTR/PTS options, then generate the invoice. |
| `/invoice` | Review and edit the generated invoice, add more line items, toggle the watermark or transaction summary, and print/download the invoice.      |

## Tech Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- `next-pwa`
- Browser Local Storage

## Getting Started

### Requirements

- Node.js (LTS recommended)
- npm

### Install dependencies

```bash
npm install
```

### Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The development command uses Webpack:

```bash
next dev --webpack
```

## Available Scripts

| Command         | Purpose                                   |
| --------------- | ----------------------------------------- |
| `npm run dev`   | Start the local development server.       |
| `npm run build` | Create a production build.                |
| `npm run start` | Run the production server after building. |
| `npm run lint`  | Run ESLint.                               |

## How to Create an Invoice

1. Open the app at `/`.
2. Enter the invoice number and date.
3. Fill in the customer's information. Previously saved customers may autofill when their name is entered.
4. Enter product details and click **Add Product** to add each item to the invoice.
5. Choose the required invoice options, including PTR/PTS mode, transaction summary, and watermark.
6. Click **Generate Invoice**.
7. On `/invoice`, review and edit the invoice. Use **Add New Line** if additional items are needed.
8. Click **Download Invoice** and choose the browser's print destination (for example, **Save as PDF**) to export it.

## GST and Invoice Calculations

For each item, the application calculates:

- Base amount = Quantity × Rate
- CGST = Base amount × (GST rate ÷ 2)
- SGST = Base amount × (GST rate ÷ 2)
- Discount = Discount percentage applied to the amount including CGST and SGST
- Line total = Amount + CGST + SGST − Discount

The invoice also displays a GST summary grouped by GST rate and the overall invoice totals.

> Verify tax rates, amounts, customer details, and invoice information before issuing an invoice. The application is a calculation and document-generation tool and does not replace professional accounting or tax review.

## Data Storage and Privacy

The application currently uses browser **Local Storage**:

- `invoice-data` — temporarily stores the invoice form data while navigating to the generated invoice page.
- `customers` — stores saved customer details for autofill.

There is no server-side database or account system in the current implementation. Data is stored in the browser/device where the app is used. Clearing browser storage may remove saved customers or other locally stored data.

## Project Structure

```text
app/
├── page.tsx            # Invoice entry form
├── invoice/
│   └── page.tsx        # Generated, editable invoice and print view
├── layout.tsx          # Root layout and metadata
├── globals.css         # Global and print styles
├── manifest.ts         # PWA manifest
└── favicon.ico

public/                 # Static assets (e.g. invoice logo/QR assets, app icons)
```

## Production Build

```bash
npm run build
npm run start
```

## Deployment

This is a Next.js application and can be deployed to platforms that support Next.js, such as Vercel, or to a compatible Node.js hosting environment.

For deployment, configure the platform to:

1. Install dependencies with `npm install`.
2. Build with `npm run build`.
3. Start the production server with `npm run start` (if using a Node.js deployment).

---

Built for Al Hiraj Distributor.
