/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from "recharts";
import {
  Sparkles,
  Search,
  Filter,
  TrendingDown,
  User,
  ShoppingBag,
  DollarSign,
  MapPin,
  Calendar,
  X,
  Clock,
  ArrowUpDown,
  Mail,
  Code,
  Database
} from "lucide-react";
import { RfmRecord } from "../types";

interface RfmAnalysisProps {
  rfmRecords: RfmRecord[];
}

export default function RfmAnalysis({ rfmRecords }: RfmAnalysisProps) {
  const [selectedSegment, setSelectedSegment] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCustomer, setSelectedCustomer] = useState<RfmRecord | null>(null);
  const [sortField, setSortField] = useState<"CustomerID" | "Recency" | "Frequency" | "Monetary">("Monetary");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // CRM CRM parameters state
  const [showCode, setShowCode] = useState<boolean>(false);
  const [codeEngine, setCodeEngine] = useState<"sql" | "python">("python");

  // Group segment summary stats
  const segmentStats = useMemo(() => {
    const counts: { [key: string]: number } = {
      All: rfmRecords.length,
      Champions: 0,
      "Loyal Customers": 0,
      "Potential Loyalists": 0,
      "New Customers": 0,
      "Need Attention": 0,
      "About to Sleep": 0,
      "At Risk": 0,
      "Can't Lose Them": 0,
      Lost: 0
    };

    const revenues: { [key: string]: number } = {};

    rfmRecords.forEach((r) => {
      if (counts[r.Segment] !== undefined) counts[r.Segment]++;
      revenues[r.Segment] = (revenues[r.Segment] || 0) + r.Monetary;
    });

    return { counts, revenues };
  }, [rfmRecords]);

  // Color mapping for segments
  const SEGMENT_COLORS: { [key: string]: string } = {
    Champions: "#10b981", // Emerald-500
    "Loyal Customers": "#3b82f6", // Blue-500
    "Potential Loyalists": "#4f46e5", // Indigo-600
    "New Customers": "#06b6d4", // Cyan-500
    Promising: "#a855f7", // Purple-500
    "Need Attention": "#f59e0b", // Amber-500
    "About to Sleep": "#64748b", // Slate-500
    "At Risk": "#ef4444", // Red-500
    "Can't Lose Them": "#e11d48", // Rose-600
    Lost: "#334155" // Slate-700
  };

  // Segment descriptions and corresponding tailored actions
  const SEGMENT_STRATEGIES: { [key: string]: { desc: string; action: string } } = {
    Champions: {
      desc: "Your ideal VIP buyers. They bought highly recently, order frequently, and generate massive spending depth.",
      action: "Enroll in rewards club, allocate limited bespoke product releases, and prompt for user-generated content reviews."
    },
    "Loyal Customers": {
      desc: "Familiar faces who buy predictably with healthy basket sizes and responsive brand interaction.",
      action: "Upsell with premium matching collection elements and bundle options. Avoid aggressive discounts so margins stay healthy."
    },
    "Potential Loyalists": {
      desc: "Recent customers with solid mid-frequency order habits who are warming up to the brand values.",
      action: "Provide tailored cross-category recommendation newsletters and offer extra loyalty points for their second purchase."
    },
    "New Customers": {
      desc: "Fresh signups who made their first checkout very recently. Basket values are typical but relationship is raw.",
      action: "Drip post-purchase care sequences, send welcome vouchers, and request their newsletter opt-in."
    },
    "Need Attention": {
      desc: "Customers with higher average transaction count who have suddenly paused purchases over last 40-75 days.",
      action: "Trigger a personalized email check-in. Showcase recent catalog expansions based on their top favorite product."
    },
    "About to Sleep": {
      desc: "Low-frequency sporadic buyers whose recency is slipping below averages. High likelihood of churning next phase.",
      action: "Trigger limited-time flash sales or free delivery codes over the weekend to stimulate a checkout impulse."
    },
    "At Risk": {
      desc: "High historical customer value who haven't made an transaction in over 100 days. High churn danger.",
      action: "Trigger urgent 'We Miss You' dynamic win-back campaigns with a custom 20% discount offer."
    },
    "Can't Lose Them": {
      desc: "Major high-spend VIPs who haven't returned in a long time. Must try highly customized manual outreach.",
      action: "Trigger direct high-prioritized service call. Share high-value loyalty renewal vouchers or custom pricing offers."
    },
    Lost: {
      desc: "Lowest rankers across Recency, Frequency, and Monetary. Stopped checking out months ago.",
      action: "Minimize active acquisition spend here. Target only once on massive clearance warehouse blowouts."
    }
  };

  // Sort and filter customer collection
  const filteredAndSortedRecords = useMemo(() => {
    let result = [...rfmRecords];

    if (selectedSegment !== "All") {
      result = result.filter((r) => r.Segment === selectedSegment);
    }

    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (r) =>
          r.CustomerID.toLowerCase().includes(q) ||
          r.Country.toLowerCase().includes(q) ||
          r.TopProduct.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];

      if (typeof valA === "string") valA = valA.toLowerCase();
      if (typeof valB === "string") valB = valB.toLowerCase();

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [rfmRecords, selectedSegment, searchQuery, sortField, sortOrder]);

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  // Convert RFM records into standard Scatter format: Recency (days) vs Frequency (count), Monetary as size
  const scatterData = useMemo(() => {
    return rfmRecords.map((r) => ({
      x: r.Recency,
      y: r.Frequency,
      z: Math.max(10, Math.min(250, r.Monetary / 10)), // bounds bubble size
      id: r.CustomerID,
      monetaryValue: r.Monetary,
      segment: r.Segment,
      color: SEGMENT_COLORS[r.Segment] || "#64748b"
    }));
  }, [rfmRecords]);

  // Handle graph point click to open inspector
  const handleScatterClick = (data: any) => {
    if (data && data.id) {
      const found = rfmRecords.find((r) => r.CustomerID === data.id);
      if (found) {
        setSelectedCustomer(found);
      }
    }
  };

  const currentStrategy = selectedCustomer
    ? SEGMENT_STRATEGIES[selectedCustomer.Segment] || { desc: "N/A", action: "N/A" }
    : null;

  return (
    <div className="space-y-6">
      {/* Code Formulation Sheet Panel */}
      <div className="flex flex-col sm:flex-row justify-between items-center bg-slate-100 border border-slate-250/60 rounded-2xl p-4 gap-4 shadow-sm">
        <div className="text-xs text-slate-500 font-medium">
          💡 The RFM coordinates (Recency, Frequency, Monetary) are classified using identical backend SQL or Pandas Quintiles rules.
        </div>
        <button
          onClick={() => setShowCode(!showCode)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-505 text-white font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer whitespace-nowrap"
        >
          <Code className="w-3.5 h-3.5" />
          {showCode ? "Hide Code Sheet" : "Inspect SQL & Python Logic"}
        </button>
      </div>

      {showCode && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4 text-slate-200 font-sans">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <h3 className="text-xs font-bold font-mono text-slate-450 uppercase tracking-widest flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-400" />
              RFM CRM Grouping Logic Formulation Sheet
            </h3>
            <div className="flex bg-slate-950 rounded-lg p-0.5 border border-slate-800 shrink-0">
              <button
                onClick={() => setCodeEngine("python")}
                className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${
                  codeEngine === "python" ? "bg-indigo-600 text-white shadow-xs" : "text-slate-400"
                }`}
              >
                Python Pandas
              </button>
              <button
                onClick={() => setCodeEngine("sql")}
                className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${
                  codeEngine === "sql" ? "bg-indigo-600 text-white shadow-xs" : "text-slate-400"
                }`}
              >
                SQL Query
              </button>
            </div>
          </div>

          <pre className="font-mono text-[10px] md:text-xs text-slate-100 select-all whitespace-pre overflow-x-auto max-h-[300px] leading-relaxed">
            {codeEngine === "sql" ? `WITH SalesTotals AS (
  -- Step 1: Filter negative totals and group transaction levels
  SELECT CustomerID, InvoiceNo, InvoiceDate, Country,
         SUM(Quantity * UnitPrice) AS OrderSpend
  FROM raw_online_retail
  WHERE CustomerID IS NOT NULL AND Quantity > 0 AND UnitPrice > 0
  GROUP BY CustomerID, InvoiceNo, InvoiceDate, Country
),
BaseRFM AS (
  -- Step 2: Compute R, F, M metrics for each Account relative to Max date snapshot
  SELECT 
    CustomerID,
    Country,
    -- Recency: Days since latest invoice date to 2025-12-31 target snapshot
    DATEDIFF('day', MAX(InvoiceDate), '2025-12-31'::TIMESTAMP) AS RecencyDays,
    -- Frequency: Count of distinct order invoice numbers
    COUNT(DISTINCT InvoiceNo) AS FrequencyOrdersCount,
    -- Monetary: Sum of absolute values spent
    SUM(OrderSpend) AS MonetarySpendTotal,
    MAX(InvoiceDate) AS LastPurchaseDate
  FROM SalesTotals
  GROUP BY CustomerID, Country
),
ScoredRFM AS (
  -- Step 3: Map individual parameters 1-5 using NTILE custom brackets
  SELECT *,
    NTILE(5) OVER (ORDER BY RecencyDays DESC) as RScore, -- Low days is higher score
    NTILE(5) OVER (ORDER BY FrequencyOrdersCount ASC) as FScore,
    NTILE(5) OVER (ORDER BY MonetarySpendTotal ASC) as MScore
  FROM BaseRFM
)
-- Step 4: Classify users based on composite RFM dimensions
SELECT *,
  (RScore + FScore + MScore) AS TotalCompositeScore,
  CASE 
    WHEN RScore >= 4 AND FScore >= 4 AND MScore >= 4 THEN 'Champions'
    WHEN RScore <= 2 AND FScore >= 3 AND MScore >= 3 THEN 'At Risk'
    WHEN RScore <= 1 AND FScore <= 2 AND MScore <= 2 THEN 'Lost'
    WHEN RScore >= 3 AND FScore >= 3 AND MScore >= 3 THEN 'Loyal Customers'
    ELSE 'Need Attention'
  END AS RFM_Marketing_Segment
FROM ScoredRFM
ORDER BY MonetarySpendTotal DESC;` : `# Python script to compute RFM scoring metrics with Pandas
import pandas as pd
import numpy as np

def calculate_rfm_segments(df, reference_date=pd.to_datetime('2025-12-31')):
    df['InvoiceDate'] = pd.to_datetime(df['InvoiceDate'])
    df['LineTotal'] = df['Quantity'] * df['UnitPrice']
    
    # 1. Drop rows with missing ID or refunds
    df_clean = df[(df['CustomerID'].notna()) & (df['Quantity'] > 0)].copy()
    
    # 2. Aggregating values per customer profile
    rfm = df_clean.groupby('CustomerID').agg({
        'InvoiceDate': lambda x: (reference_date - x.max()).days, # Recency
        'InvoiceNo': 'nunique',                                  # Frequency
        'LineTotal': 'sum'                                       # Monetary
    }).reset_index()
    
    rfm.columns = ['CustomerID', 'Recency', 'Frequency', 'Monetary']
    
    # 3. Use pandas qcut to divide into quintiles (1-5 boundaries)
    rfm['RScore'] = pd.qcut(rfm['Recency'], 5, labels=[5, 4, 3, 2, 1])
    rfm['FScore'] = pd.qcut(rfm['Frequency'].rank(method='first'), 5, labels=[1, 2, 3, 4, 5])
    rfm['MScore'] = pd.qcut(rfm['Monetary'], 5, labels=[1, 2, 3, 4, 5])
    
    # 4. Marketing segment assignment mapper
    def assign_segment(row):
        r, f, m = int(row['RScore']), int(row['FScore']), int(row['MScore'])
        if r >= 4 and f >= 4 and m >= 4:
            return 'Champions'
        elif r <= 2 and f >= 3 and m >= 3:
            return 'At Risk'
        elif r <= 1 and f <= 2 and m <= 2:
            return 'Lost'
        elif r >= 3 and f >= 3 and m >= 3:
            return 'Loyal Customers'
        else:
            return 'Need Attention'
            
    rfm['Segment'] = rfm.apply(assign_segment, axis=1)
    return rfm`}
          </pre>
        </div>
      )}

      {/* RFM Explanation and Segment Filters Row */}
      <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-indigo-500" />
          R-F-M Segmentation Panel & CRM Control Center
        </h2>
        <p className="text-slate-500 text-sm max-w-4xl mb-5">
          RFM represents <strong className="text-slate-700">Recency</strong> (days since last receipt),{" "}
          <strong className="text-slate-700">Frequency</strong> (total orders), and{" "}
          <strong className="text-slate-700">Monetary Value</strong> (net billing). By ranking customers 1-5 across these coordinates, we partition accounts into distinct marketing segments for surgical copy-targeting.
        </p>

        {/* Dynamic Horizontal Filter Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          {Object.keys(segmentStats.counts).map((seg) => (
            <button
              key={seg}
              onClick={() => setSelectedSegment(seg)}
              style={{
                borderColor: selectedSegment === seg ? SEGMENT_COLORS[seg] || "#4f46e5" : "rgba(241, 245, 249, 1)"
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                selectedSegment === seg
                  ? "bg-slate-50 font-bold"
                  : "bg-white hover:bg-slate-50 text-slate-600 border-slate-100"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: SEGMENT_COLORS[seg] || "#4f46e5" }}
              />
              <span>{seg}</span>
              <span className="bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md font-mono font-bold text-[9px]">
                {segmentStats.counts[seg]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Interactive Scatter Graph Space */}
        <div className="lg:col-span-7 bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-slate-800 text-sm mb-1">
              Recency vs. Frequency Relationship Scatter Map
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Points placed top-left buy regularly and recently (High loyalty). Points far right bought long ago. Bubble radius equates to overall spent value ($). Click nodes to inspect.
            </p>

            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 10 }}>
                  <XAxis
                    type="number"
                    dataKey="x"
                    name="Recency"
                    unit=" days"
                    label={{ value: "Recency (Days Since Last Order)", position: "bottom", offset: 0, fill: "#475569", fontSize: 10, fontWeight: 500 }}
                    stroke="#94a3b8"
                    reversed
                  />
                  <YAxis
                    type="number"
                    dataKey="y"
                    name="Frequency"
                    unit=" orders"
                    label={{ value: "Frequency (Total Orders)", angle: -90, position: "insideLeft", offset: 10, fill: "#475569", fontSize: 10, fontWeight: 500 }}
                    stroke="#94a3b8"
                  />
                  <ZAxis type="number" dataKey="z" range={[50, 480]} />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-3.5 rounded-xl border border-slate-800 shadow-xl text-xs space-y-1.5 font-sans">
                            <div className="flex justify-between items-center font-bold">
                              <span>Customer {data.id}</span>
                              <span
                                className="px-2 py-0.5 rounded-md text-[9px]"
                                style={{ backgroundColor: data.color }}
                              >
                                {data.segment}
                              </span>
                            </div>
                            <div className="h-[1px] bg-slate-800 my-1" />
                            <div>Recency: <strong className="font-mono text-indigo-300">{data.x} days</strong> ago</div>
                            <div>Frequency: <strong className="font-mono text-indigo-300">{data.y} receipts</strong></div>
                            <div>Monetary Value: <strong className="font-mono text-indigo-300">${data.monetaryValue.toLocaleString()}</strong></div>
                            <div className="text-[10px] text-slate-400 italic mt-1 font-medium">Click to lock explorer</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Scatter
                    data={scatterData}
                    onClick={(e) => handleScatterClick(e)}
                    className="cursor-pointer"
                  >
                    {scatterData.map((entry, index) => {
                      // Highlights only selected category if filter is applied
                      const isPart = selectedSegment === "All" || entry.segment === selectedSegment;
                      return (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color}
                          fillOpacity={isPart ? 0.85 : 0.08}
                          stroke={entry.color}
                          strokeWidth={isPart ? 1.5 : 0.2}
                        />
                      );
                    })}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 font-sans border-t border-slate-100 pt-3 mt-4">
            💡 <strong>Observation Note:</strong> Recency axis is mathematically inverted (left-directed is high performance) to mirror standard Tableau marketing maps, maintaining high-proximity clusters visually congruent with CRM standards.
          </div>
        </div>

        {/* Right Customer CRM Profile / Strategy Card */}
        <div className="lg:col-span-5 bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          {selectedCustomer ? (
            <div className="h-full flex flex-col justify-between space-y-5">
              {/* Header profile */}
              <div>
                <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white"
                      style={{ backgroundColor: SEGMENT_COLORS[selectedCustomer.Segment] }}
                    >
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-md">Customer ID {selectedCustomer.CustomerID}</h3>
                      <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5" />
                        {selectedCustomer.Country}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedCustomer(null)}
                    className="p-1 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-4 h-4 text-slate-400" />
                  </button>
                </div>

                {/* RFM Ranks */}
                <div className="grid grid-cols-3 gap-3 mt-4">
                  <div className="bg-slate-50 p-2.5 rounded-xl text-center border border-slate-100">
                    <span className="text-[9px] font-bold text-slate-400 uppercase">Recency score</span>
                    <div className="text-xl font-mono font-black text-slate-700 mt-0.5">{selectedCustomer.RScore} / 5</div>
                    <span className="text-[10px] text-slate-500 font-medium font-sans">
                      ({selectedCustomer.Recency} days)
                    </span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl text-center border border-slate-100">
                    <span className="text-[9px] font-bold text-slate-400 uppercase">Frequency score</span>
                    <div className="text-xl font-mono font-black text-slate-700 mt-0.5">{selectedCustomer.FScore} / 5</div>
                    <span className="text-[10px] text-slate-500 font-medium font-sans">
                      ({selectedCustomer.Frequency} orders)
                    </span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl text-center border border-slate-100">
                    <span className="text-[9px] font-bold text-slate-400 uppercase">Monetary score</span>
                    <div className="text-xl font-mono font-black text-slate-700 mt-0.5">{selectedCustomer.MScore} / 5</div>
                    <span className="text-[10px] text-slate-500 font-medium font-sans">
                      (${selectedCustomer.Monetary.toLocaleString()})
                    </span>
                  </div>
                </div>

                {/* Additional metrics */}
                <div className="space-y-3 mt-4">
                  <div className="flex justify-between text-xs py-1.5 border-b border-slate-100">
                    <span className="text-slate-400 font-medium flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-slate-300" /> Favorite Item
                    </span>
                    <span className="font-semibold text-slate-700 max-w-[200px] text-right truncate">
                      {selectedCustomer.TopProduct}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs py-1.5 border-b border-slate-100">
                    <span className="text-slate-400 font-medium flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-300" /> last Purchase
                    </span>
                    <span className="font-mono font-bold text-slate-600">
                      {selectedCustomer.LastPurchaseDate}
                    </span>
                  </div>
                </div>

                {/* CRM copy targeted script */}
                <div className="mt-5 space-y-3">
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
                    <h4 className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Segmentation Diagnosis
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed font-sans font-medium">
                      {currentStrategy?.desc}
                    </p>
                  </div>

                  <div className="p-4 bg-indigo-950 text-indigo-50 rounded-xl space-y-1.5 shadow-md">
                    <h4 className="text-[10px] font-black text-indigo-300 uppercase tracking-widest flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" /> Core CRM Action Playbook
                    </h4>
                    <p className="text-xs leading-relaxed font-sans font-medium text-white">
                      {currentStrategy?.action}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action trigger button */}
              <button
                onClick={() => alert(`Targeting campaign locked for Customer ${selectedCustomer.CustomerID}. Outreach transactional email was placed into staging queue.`)}
                className="w-full py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2"
              >
                Trigger Trigger Outreach Flow
              </button>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 p-8">
              <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center mb-3.5">
                <User className="w-6 h-6 text-slate-300" />
              </div>
              <h4 className="font-semibold text-slate-700 text-sm mb-1">CRM Target Inspector</h4>
              <p className="text-xs text-slate-400 max-w-[240px] leading-relaxed">
                Click any customer row in the table below or hover/tap a point in the scatter chart above to load deep profile telemetry and customized campaign scripts.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Database Customer Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
        {/* Table Filters */}
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-slate-800 text-md">Customer RFM Metrics Database</h3>
            <p className="text-xs text-slate-400">Showing {filteredAndSortedRecords.length} accounts classified in category: <span className="font-bold text-indigo-600">"{selectedSegment}"</span></p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Client ID, Country..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white w-full sm:w-[220px] transition-all"
              />
            </div>
          </div>
        </div>

        {/* Actual Grid Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/70 text-slate-500 uppercase tracking-wider border-b border-slate-150 font-semibold text-[10px]">
                <th
                  onClick={() => handleSort("CustomerID")}
                  className="px-6 py-3.5 cursor-pointer hover:bg-slate-100/50 transition-colors"
                >
                  <span className="flex items-center gap-1">
                    Client ID <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort("Recency")}
                  className="px-4 py-3.5 text-center cursor-pointer hover:bg-slate-100/50 transition-colors"
                >
                  <span className="flex items-center gap-1 justify-center">
                    Recency <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort("Frequency")}
                  className="px-4 py-3.5 text-center cursor-pointer hover:bg-slate-100/50 transition-colors"
                >
                  <span className="flex items-center gap-1 justify-center">
                    Frequency <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort("Monetary")}
                  className="px-6 py-3.5 text-right cursor-pointer hover:bg-slate-100/50 transition-colors"
                >
                  <span className="flex items-center gap-1 justify-end">
                    Monetary Spend <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </span>
                </th>
                <th className="px-6 py-3.5 text-center font-semibold">R-F-M Score</th>
                <th className="px-6 py-3.5 font-semibold">Segment Group</th>
                <th className="px-6 py-3.5 font-semibold">Top Purchased Design</th>
                <th className="px-6 py-3.5">Country</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-slate-600">
              {filteredAndSortedRecords.map((r, rIdx) => {
                const isSelected = selectedCustomer?.CustomerID === r.CustomerID;
                return (
                  <tr
                    key={r.CustomerID}
                    onClick={() => setSelectedCustomer(r)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? "bg-indigo-50/20 hover:bg-indigo-50/30" : "hover:bg-slate-50/50"
                    }`}
                  >
                    {/* ID */}
                    <td className="px-6 py-3 text-slate-900 font-bold font-sans flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {r.CustomerID}
                    </td>

                    {/* Recency */}
                    <td className="px-4 py-3 text-center">
                      <span className="font-semibold text-slate-700">{r.Recency}</span>
                      <span className="text-[10px] text-slate-400"> days</span>
                    </td>

                    {/* Frequency */}
                    <td className="px-4 py-3 text-center">
                      <span className="font-bold text-slate-700">{r.Frequency}</span>
                      <span className="text-[10px] text-slate-400"> orders</span>
                    </td>

                    {/* Monetary */}
                    <td className="px-6 py-3 text-right font-bold text-slate-800">
                      ${r.Monetary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Scores R-F-M */}
                    <td className="px-6 py-3 text-center">
                      <div className="flex justify-center gap-1">
                        <span className="bg-rose-50 text-rose-600 px-1.5 py-0.5 rounded text-[10px] font-bold">R:{r.RScore}</span>
                        <span className="bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded text-[10px] font-bold">F:{r.FScore}</span>
                        <span className="bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded text-[10px] font-bold">M:{r.MScore}</span>
                      </div>
                    </td>

                    {/* Segment Pill */}
                    <td className="px-6 py-3">
                      <span
                        className="px-2.5 py-1 rounded-full text-[10px] font-semibold text-white whitespace-nowrap shadow-sm shadow-slate-100 inline-block font-sans"
                        style={{ backgroundColor: SEGMENT_COLORS[r.Segment] || "#64748b" }}
                      >
                        {r.Segment}
                      </span>
                    </td>

                    {/* Favorite item */}
                    <td className="px-6 py-3 font-sans max-w-[200px] truncate text-slate-500 whitespace-nowrap font-medium text-xs">
                      {r.TopProduct}
                    </td>

                    {/* Country */}
                    <td className="px-6 py-3 font-sans text-slate-400">{r.Country}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
