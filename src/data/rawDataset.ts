/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Transaction } from "../types";

// Seed data definitions for e-commerce transactions
export const PRODUCT_SEEDS = [
  { StockCode: "85123A", Description: "WHITE HANGING HEART T-LIGHT HOLDER", UnitPrice: 1.65 },
  { StockCode: "22423", Description: "REGENCY CAKESTAND 3 TIER", UnitPrice: 12.75 },
  { StockCode: "84879", Description: "ASSORTED COLOUR BIRD ORNAMENT", UnitPrice: 1.69 },
  { StockCode: "47566", Description: "PARTY BUNTING", UnitPrice: 4.65 },
  { StockCode: "22720", Description: "SET OF 3 CAKE TINS PANTRY DESIGN", UnitPrice: 4.95 },
  { StockCode: "21212", Description: "PACK OF 72 RETROSPOT EYELET", UnitPrice: 0.55 },
  { StockCode: "22197", Description: "POPCORN HOLDER", UnitPrice: 0.85 },
  { StockCode: "22960", Description: "JAM MAKING SET WITH JARS", UnitPrice: 2.25 },
  { StockCode: "85099B", Description: "JUMBO BAG RED RETROSPOT", UnitPrice: 1.79 },
  { StockCode: "22086", Description: "PAPER CHAIN KIT 50'S CHRISTMAS", UnitPrice: 2.95 },
  { StockCode: "21931", Description: "JUMBO BAG SALLY FLOWERS", UnitPrice: 1.95 },
  { StockCode: "22383", Description: "LUNCH BAG SUKI DESIGN", UnitPrice: 1.65 },
  { StockCode: "20725", Description: "LUNCH BAG RED RETROSPOT", UnitPrice: 1.65 },
  { StockCode: "82482", Description: "WOODEN PICTURE FRAME", UnitPrice: 2.95 },
  { StockCode: "22727", Description: "ALARM CLOCK BAKELITE RED", UnitPrice: 3.75 },
  { StockCode: "22728", Description: "ALARM CLOCK BAKELITE GREEN", UnitPrice: 3.75 }
];

export const COUNTRIES = ["United Kingdom", "Germany", "France", "EIRE", "Spain", "Netherlands", "Belgium"];

// Let's programmatically generate a statistically interesting dataset of ~400 transaction records
// with consistent customer join months, repeats, cancellations, and duplicate rows.
export function generateECommerceDataset(): {
  raw: Transaction[];
  stats: {
    totalRows: number;
    duplicateRows: number;
    nullCustomerRows: number;
    cancellationRows: number;
    cleanRows: number;
  };
} {
  const transactions: Transaction[] = [];
  
  // Define customer profiles, their joining (cohort) month in 2025, and purchase behavior
  const customers = [
    // Cohort 2025-01 (High activity, loyal)
    { id: "17850", cohortMonth: 1, repeatProb: 0.85, aovMultiplier: 1.8, country: "United Kingdom" },
    { id: "13047", cohortMonth: 1, repeatProb: 0.70, aovMultiplier: 1.2, country: "United Kingdom" },
    { id: "12583", cohortMonth: 1, repeatProb: 0.75, aovMultiplier: 2.5, country: "France" },
    { id: "13748", cohortMonth: 1, repeatProb: 0.40, aovMultiplier: 1.0, country: "United Kingdom" },
    { id: "15100", cohortMonth: 1, repeatProb: 0.15, aovMultiplier: 0.8, country: "United Kingdom" }, // Churns early
    
    // Cohort 2025-02
    { id: "15291", cohortMonth: 2, repeatProb: 0.65, aovMultiplier: 1.4, country: "United Kingdom" },
    { id: "14688", cohortMonth: 2, repeatProb: 0.80, aovMultiplier: 1.1, country: "United Kingdom" },
    { id: "12431", cohortMonth: 2, repeatProb: 0.60, aovMultiplier: 2.0, country: "Australia" },
    { id: "17511", cohortMonth: 2, repeatProb: 0.90, aovMultiplier: 3.2, country: "United Kingdom" }, // Champion
    { id: "13408", cohortMonth: 2, repeatProb: 0.30, aovMultiplier: 0.9, country: "United Kingdom" },
    
    // Cohort 2025-03
    { id: "13767", cohortMonth: 3, repeatProb: 0.75, aovMultiplier: 1.5, country: "United Kingdom" },
    { id: "15544", cohortMonth: 3, repeatProb: 0.20, aovMultiplier: 0.7, country: "United Kingdom" }, // Drops off
    { id: "16210", cohortMonth: 3, repeatProb: 0.50, aovMultiplier: 1.0, country: "Germany" },
    { id: "13801", cohortMonth: 3, repeatProb: 0.45, aovMultiplier: 1.2, country: "United Kingdom" },
    
    // Cohort 2025-04
    { id: "14456", cohortMonth: 4, repeatProb: 0.55, aovMultiplier: 1.1, country: "United Kingdom" },
    { id: "12347", cohortMonth: 4, repeatProb: 0.85, aovMultiplier: 2.1, country: "Iceland" }, // Very loyal
    { id: "13021", cohortMonth: 4, repeatProb: 0.60, aovMultiplier: 1.3, country: "United Kingdom" },
    
    // Cohort 2025-05
    { id: "14088", cohortMonth: 5, repeatProb: 0.75, aovMultiplier: 2.8, country: "United Kingdom" }, // Big spender
    { id: "15311", cohortMonth: 5, repeatProb: 0.88, aovMultiplier: 1.6, country: "United Kingdom" },
    { id: "18102", cohortMonth: 5, repeatProb: 0.92, aovMultiplier: 4.5, country: "United Kingdom" }, // Champion whale
    
    // Cohort 2025-06
    { id: "14298", cohortMonth: 6, repeatProb: 0.65, aovMultiplier: 2.0, country: "United Kingdom" },
    { id: "16029", cohortMonth: 6, repeatProb: 0.82, aovMultiplier: 3.5, country: "United Kingdom" }, // Whaley
    { id: "16446", cohortMonth: 6, repeatProb: 0.10, aovMultiplier: 0.5, country: "United Kingdom" }, // Lost
    
    // Cohort 2025-07
    { id: "17450", cohortMonth: 7, repeatProb: 0.85, aovMultiplier: 3.9, country: "United Kingdom" }, // Big Champion
    { id: "12748", cohortMonth: 7, repeatProb: 0.90, aovMultiplier: 1.5, country: "United Kingdom" },
    
    // Cohort 2025-08
    { id: "15039", cohortMonth: 8, repeatProb: 0.70, aovMultiplier: 1.2, country: "United Kingdom" },
    { id: "12820", cohortMonth: 8, repeatProb: 0.60, aovMultiplier: 1.4, country: "United Kingdom" },
    
    // Cohort 2025-09
    { id: "13263", cohortMonth: 9, repeatProb: 0.50, aovMultiplier: 1.0, country: "United Kingdom" },
    { id: "14527", cohortMonth: 9, repeatProb: 0.75, aovMultiplier: 1.3, country: "United Kingdom" },
    
    // Cohort 2025-10
    { id: "15808", cohortMonth: 10, repeatProb: 0.40, aovMultiplier: 1.1, country: "United Kingdom" },
    { id: "17841", cohortMonth: 10, repeatProb: 0.80, aovMultiplier: 1.4, country: "United Kingdom" },
    
    // Cohort 2025-11 (Newer, high immediate retention but short history)
    { id: "13694", cohortMonth: 11, repeatProb: 0.85, aovMultiplier: 2.5, country: "United Kingdom" },
    { id: "17017", cohortMonth: 11, repeatProb: 0.60, aovMultiplier: 1.2, country: "United Kingdom" },
    { id: "14606", cohortMonth: 11, repeatProb: 0.75, aovMultiplier: 1.1, country: "United Kingdom" },
    
    // Cohort 2025-12 (Brand new, Month 0 only)
    { id: "15005", cohortMonth: 12, repeatProb: 0.50, aovMultiplier: 1.0, country: "United Kingdom" },
    { id: "14156", cohortMonth: 12, repeatProb: 0.88, aovMultiplier: 3.2, country: "EIRE" }
  ];

  let invoiceCounter = 536365;

  // Let's keep counters to log in our stats summary
  let duplicateCount = 0;
  let nullCustomerCount = 0;
  let cancellationCount = 0;

  // Track customer's last invoice and created transactions
  const customerLastPurchaseIndexMap = new Map<string, number>();

  customers.forEach((cust) => {
    // Generate transactions for this customer starting in their join month
    const startM = cust.cohortMonth;
    
    // 1. First (joining) order is guaranteed!
    const baseDate = new Date(`2025-${String(startM).padStart(2, "0")}-10T10:30:00Z`);
    // Randomize day slightly (1 to 28)
    const startDay = Math.floor(Math.random() * 25) + 1;
    baseDate.setDate(startDay);

    const invNo = String(invoiceCounter++);
    
    // Create an order containing 2 to 5 random products
    const itemsCount = Math.floor(Math.random() * 4) + 2; 
    const purchasedProducts: typeof PRODUCT_SEEDS = [];
    
    for (let i = 0; i < itemsCount; i++) {
      const prod = PRODUCT_SEEDS[Math.floor(Math.random() * PRODUCT_SEEDS.length)];
      if (!purchasedProducts.includes(prod)) {
        purchasedProducts.push(prod);
      }
    }

    const firstPurchaseIndices: number[] = [];

    purchasedProducts.forEach((prod) => {
      // Quantity scale by customer profile
      const qty = Math.floor((Math.random() * 6 + 1) * cust.aovMultiplier) + 1;
      const tx: Transaction = {
        InvoiceNo: invNo,
        StockCode: prod.StockCode,
        Description: prod.Description,
        Quantity: qty,
        InvoiceDate: baseDate.toISOString(),
        UnitPrice: prod.UnitPrice,
        CustomerID: cust.id,
        Country: cust.country
      };
      
      transactions.push(tx);
      firstPurchaseIndices.push(transactions.length - 1);
    });

    // 2. Generate potential return/cancellation for this first order (about 10% chance)
    if (Math.random() < 0.12 && firstPurchaseIndices.length > 0) {
      const cancelTargetIndex = firstPurchaseIndices[Math.floor(Math.random() * firstPurchaseIndices.length)];
      const cancelTarget = transactions[cancelTargetIndex];
      const cancelDate = new Date(cancelTarget.InvoiceDate);
      cancelDate.setDate(cancelDate.getDate() + 3 + Math.floor(Math.random() * 5)); // 3-8 days later

      transactions.push({
        InvoiceNo: "C" + cancelTarget.InvoiceNo,
        StockCode: cancelTarget.StockCode,
        Description: "Manual return of: " + cancelTarget.Description,
        Quantity: -Math.max(1, Math.floor(cancelTarget.Quantity * 0.5)), // partial cancel
        InvoiceDate: cancelDate.toISOString(),
        UnitPrice: cancelTarget.UnitPrice,
        CustomerID: cust.id,
        Country: cust.country
      });
      cancellationCount++;
    }

    // 3. Generate repeat purchases in subsequent months according to their retention probability
    let active = true;
    let currentM = startM + 1;

    while (currentM <= 12 && active) {
      // retention probability decays over time
      const monthsElapsed = currentM - startM;
      const decayFactor = Math.pow(0.88, monthsElapsed - 1); 
      const currentPurchacingProb = cust.repeatProb * decayFactor;

      if (Math.random() < currentPurchacingProb) {
        // Customer bought again this month!
        const orderDate = new Date(`2025-${String(currentM).padStart(2, "0")}-10T14:15:00Z`);
        const orderDay = Math.floor(Math.random() * 25) + 1;
        orderDate.setDate(orderDay);

        const repeatInvNo = String(invoiceCounter++);
        const itemsInOrder = Math.floor(Math.random() * 3) + 1;
        const repeatProducts: typeof PRODUCT_SEEDS = [];

        for (let i = 0; i < itemsInOrder; i++) {
          const prod = PRODUCT_SEEDS[Math.floor(Math.random() * PRODUCT_SEEDS.length)];
          if (!repeatProducts.includes(prod)) {
            repeatProducts.push(prod);
          }
        }

        repeatProducts.forEach((prod) => {
          const qty = Math.floor((Math.random() * 5 + 1) * cust.aovMultiplier) + 1;
          transactions.push({
            InvoiceNo: repeatInvNo,
            StockCode: prod.StockCode,
            Description: prod.Description,
            Quantity: qty,
            InvoiceDate: orderDate.toISOString(),
            UnitPrice: prod.UnitPrice,
            CustomerID: cust.id,
            Country: cust.country
          });
        });
      } else {
        // Did not purchase this month.
        // There is a chance they might resurrect in a future month (so profile remains alive but missing this month),
        // or they might churn permanently (active = false).
        if (Math.random() < 0.6) {
          active = false; // permanent churn
        }
      }
      currentM++;
    }
  });

  // 4. Inject Anonymous Purchases (anonymous checkouts)
  // These will have missing (null or undefined) CustomerID
  const anonymousDates = [
    "2025-01-15T09:12:00Z", "2025-02-23T11:45:00Z", "2025-03-04T12:05:00Z",
    "2025-04-12T16:20:00Z", "2025-05-18T10:14:00Z", "2025-06-22T08:31:00Z",
    "2025-07-15T15:04:00Z", "2025-08-09T14:52:00Z", "2025-09-24T11:11:00Z",
    "2025-10-18T13:40:00Z", "2025-11-05T12:02:00Z", "2025-12-14T10:55:00Z"
  ];

  anonymousDates.forEach((rawDate) => {
    // Generate a batch of 2-3 transactions per anonymous trip
    const anonInv = String(invoiceCounter++);
    const itemsCount = Math.floor(Math.random() * 2) + 2;
    for (let i = 0; i < itemsCount; i++) {
      const prod = PRODUCT_SEEDS[Math.floor(Math.random() * PRODUCT_SEEDS.length)];
      const qty = Math.floor(Math.random() * 5) + 1;
      transactions.push({
        InvoiceNo: anonInv,
        StockCode: prod.StockCode,
        Description: prod.Description,
        Quantity: qty,
        InvoiceDate: rawDate,
        UnitPrice: prod.UnitPrice,
        CustomerID: null, // represents missing/dirty data
        Country: COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)]
      });
      nullCustomerCount++;
    }
  });

  // 5. Inject Exact Duplicate Rows
  // Duplicate about 15 rows completely to simulate double-clicks or server logs redundancy
  const duplicateCandidatesIndices = [10, 32, 55, 87, 120, 150, 192, 210, 245, 280];
  duplicateCandidatesIndices.forEach((idx) => {
    if (idx < transactions.length) {
      const original = transactions[idx];
      transactions.splice(idx + 1, 0, { ...original }); // insert next to it
      duplicateCount++;
    }
  });

  // Sort logically by InvoiceDate to resemble a realistic web-transaction log
  transactions.sort((a, b) => new Date(a.InvoiceDate).getTime() - new Date(b.InvoiceDate).getTime());

  const totalRows = transactions.length;
  const cleanRows = totalRows - duplicateCount - nullCustomerCount;

  return {
    raw: transactions,
    stats: {
      totalRows,
      duplicateRows: duplicateCount,
      nullCustomerRows: nullCustomerCount,
      cancellationRows: cancellationCount,
      cleanRows
    }
  };
}
