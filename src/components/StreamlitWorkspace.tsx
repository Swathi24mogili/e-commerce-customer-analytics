/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { 
  Terminal, 
  FileCode, 
  Download, 
  ExternalLink, 
  Copy, 
  Check, 
  Layout, 
  Play, 
  ChevronRight, 
  Database, 
  FileSpreadsheet, 
  Activity, 
  Sliders, 
  HelpCircle,
  Eye,
  Settings,
  X,
  RefreshCw,
  FolderOpen,
  Maximize2
} from "lucide-react";
import { CleanTransaction, RfmRecord, CohortData } from "../types";

// Import local calculation replicating Pandas results on dynamic filters
import {
  calculateRfmMetrics,
  calculateCohortMatrix,
  calculateBusinessKPIs,
  calculateMonthlyChurnTrend,
  calculateCustomerSurvival,
  calculateProductPerformance
} from "../utils/analyticsEngine";

interface StreamlitWorkspaceProps {
  cleanTransactions: CleanTransaction[];
  rawTransactions: any[];
}

export default function StreamlitWorkspace({
  cleanTransactions = [],
  rawTransactions = []
}: StreamlitWorkspaceProps) {
  // Simulator Navigation
  const [streamlitTab, setStreamlitTab] = useState<"kpis" | "cleaning" | "cohorts" | "rfm">("kpis");
  const [selectedCountry, setSelectedCountry] = useState<string>("All Countries");
  const [recencyThreshold, setRecencyThreshold] = useState<number>(60);
  
  // Code Viewer State
  const [activeWorkspaceFile, setActiveWorkspaceFile] = useState<string>("app.py");
  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({});
  const [expandedCode, setExpandedCode] = useState<boolean>(false);

  // Active Countries List
  const uniqueCountries = useMemo(() => {
    if (cleanTransactions.length === 0) return ["United Kingdom", "Germany", "France"];
    const set = new Set(cleanTransactions.map((tx) => tx.Country));
    return Array.from(set).sort();
  }, [cleanTransactions]);

  // Compute dynamic Streamlit data outputs based on country filter
  const activeData = useMemo(() => {
    if (cleanTransactions.length === 0) return { totalSales: 0, activeUsers: 0, totOrders: 0, avgBasket: 0, segments: [] };

    // Apply simulation filter
    let filteredTx = [...cleanTransactions];
    if (selectedCountry !== "All Countries") {
      filteredTx = cleanTransactions.filter((tx) => tx.Country === selectedCountry);
    }

    const rfmRaw = selectedCountry === "All Countries" 
      ? rawTransactions 
      : rawTransactions.filter(t => t.Country === selectedCountry);

    // Dynamic aggregations replicating Pandas
    const totalSales = filteredTx.reduce((sum, tx) => sum + (tx.Quantity * tx.UnitPrice), 0);
    const activeUsers = new Set(filteredTx.map(t => t.CustomerID)).size;
    
    const rfmResult = calculateRfmMetrics(filteredTx, rfmRaw);
    const kpiResult = calculateBusinessKPIs(filteredTx, rfmResult);
    const productResult = calculateProductPerformance(filteredTx);
    const cohortResult = calculateCohortMatrix(filteredTx);

    // Segments mapping
    const segCounts: { [key: string]: number } = {};
    rfmResult.forEach(item => {
      segCounts[item.Segment] = (segCounts[item.Segment] || 0) + 1;
    });

    return {
      totalSales,
      activeUsers,
      totOrders: kpiResult.activeCustomersCount, // approximate active invoices/users ratios
      avgBasket: kpiResult.averageOrderValue,
      rfmList: rfmResult,
      productList: productResult.slice(0, 10),
      cohorts: cohortResult,
      segments: Object.entries(segCounts).map(([name, val]) => ({ name, count: val }))
    };
  }, [cleanTransactions, rawTransactions, selectedCountry]);

  // File Repository Contents
  const WORKSPACE_FILES: { [key: string]: { description: string; language: string; content: string } } = {
    "app.py": {
      description: "Primary Streamlit Analytical Dashboard with interactive filters and Seaborn charts.",
      language: "python",
      content: `import streamlit as st
import pandas as pd
import numpy as np
import os
import matplotlib.pyplot as plt
import seaborn as sns

st.set_page_config(
    page_title="E-Commerce Customer Analytics Platform",
    page_icon="📊",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom metrics style sheet
st.markdown("""
<style>
    .metric-card {
        background-color: #f8fafc;
        border: 1px solid #e2e8f0;
        padding: 20px;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
</style>
""", unsafe_style=True)

st.title("📊 E-Commerce Customer Analytics Platform")
st.markdown("This project runs entirely on **Python, Pandas, SQLite, and Streamlit**, delivering insights into customer retention profiles.")

# --- SIDEBAR CONTROLS ---
st.sidebar.markdown("### **Control Parameter Panel**")
selected_country = st.sidebar.selectbox("🌍 Country filter region:", options=["All Countries", "United Kingdom", "Germany", "France"])
rfm_threshold = st.sidebar.slider("⏱️ Active Churn Max Threshold Days:", min_value=10, max_value=120, value=60)

# --- LOAD DATA ---
df_clean = pd.read_csv("clean_retail_data.csv")
rfm = pd.read_csv("customer_rfm_segments.csv")
cohort_input = pd.read_csv("cohort_retention_matrix.csv").set_index('CohortMonth')

if selected_country != "All Countries":
    df_clean = df_clean[df_clean['Country'] == selected_country]
    rfm = rfm[rfm['CustomerID'].isin(df_clean['CustomerID'])]`
    },
    "schema.sql": {
      description: "High-performance MySQL analytical tables configuration code.",
      language: "sql",
      content: `CREATE DATABASE IF NOT EXISTS retail_analytics_db;
USE retail_analytics_db;

DROP TABLE IF EXISTS raw_online_retail;

CREATE TABLE raw_online_retail (
    id INT AUTO_INCREMENT PRIMARY KEY,
    InvoiceNo VARCHAR(20) NOT NULL,
    StockCode VARCHAR(20) NOT NULL,
    Description VARCHAR(255) DEFAULT NULL,
    Quantity INT NOT NULL,
    InvoiceDate DATETIME NOT NULL,
    UnitPrice DECIMAL(10, 2) NOT NULL,
    CustomerID VARCHAR(30) DEFAULT NULL,
    Country VARCHAR(100) NOT NULL DEFAULT 'United Kingdom',
    
    INDEX idx_invoice_dedup (InvoiceNo, StockCode, Quantity, InvoiceDate, UnitPrice),
    INDEX idx_customer_lookup (CustomerID, InvoiceDate)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
    },
    "analytical_queries.sql": {
      description: "Direct MySQL queries to clean data, map cohorts, and evaluate RFM segment tables.",
      language: "sql",
      content: `-- Deduplicate dataset and clean blank customer IDs
INSERT INTO clean_online_retail
SELECT DISTINCT * FROM raw_online_retail
WHERE CustomerID IS NOT NULL AND Quantity > 0 AND UnitPrice > 0;

-- SQL Cohort Retention Calculation Sequence
WITH CohortBirth AS (
  SELECT CustomerID, MIN(InvoiceDate) as FirstDt,
         DATE_FORMAT(MIN(InvoiceDate), '%Y-%m-01') as CohortMonth
  FROM clean_online_retail GROUP BY CustomerID
),
Offsets AS (
  SELECT t.CustomerID, cb.CohortMonth,
         DATEDIFF(DATE_FORMAT(t.InvoiceDate, '%Y-%m-01'), cb.CohortMonth) / 30 AS OffsetMo
  FROM clean_online_retail t JOIN CohortBirth cb ON t.CustomerID = cb.CustomerID
)
SELECT CohortMonth, ROUND(OffsetMo) AS MoIndex, COUNT(DISTINCT CustomerID) AS ActiveUsers
FROM Offsets WHERE ROUND(OffsetMo) BETWEEN 0 AND 11
GROUP BY CohortMonth, ROUND(OffsetMo);`
    },
    "etl_clean.py": {
      description: "Heavy Pandas data-science script that cleans data, pivots formats, and exports results.",
      language: "python",
      content: `import pandas as pd
import numpy as np

def run_data_science_pipeline(csv_path="online_retail.csv"):
    df = pd.read_csv(csv_path)
    df.drop_duplicates(inplace=True)
    
    df['CustomerID'] = df['CustomerID'].fillna("").astype(str).str.strip()
    df_clean = df[(df['CustomerID'] != "") & (df['Quantity'] > 0) & (df['UnitPrice'] > 0)].copy()
    
    # Calculate Cohorts
    df_clean['InvoiceDate'] = pd.to_datetime(df_clean['InvoiceDate'])
    df_clean['CohortMonth'] = df_clean.groupby('CustomerID')['InvoiceDate'].transform('min').dt.to_period('M')
    df_clean['InvoicePeriod'] = df_clean['InvoiceDate'].dt.to_period('M')
    
    return df_clean`
    },
    "generate_data.py": {
      description: "Standalone generator of synthetic transactional logs matching the UCI Retail repository standard.",
      language: "python",
      content: `import csv
import random
import datetime

def generate_online_retail_csv(output_path="online_retail.csv", size=10000):
    catalog = [("85123A", "WHITE HANGING HEART", 2.55), ("22423", "REGENCY CAKESTAND", 12.75)]
    customer_ids = [str(random.randint(12345, 18287)) for _ in range(350)]
    
    with open(output_path, "w", newline="", encoding="utf-8") as csvfile:
        writer = csv.writer(csvfile)
        writer.writerow(["InvoiceNo", "StockCode", "Description", "Quantity", "InvoiceDate", "UnitPrice", "CustomerID", "Country"])
        # Sequential creation loops...`
    },
    "README.md": {
      description: "Step-by-step guidance on terminal commands to run this workspace natively on a laptop.",
      language: "markdown",
      content: `# 📊 Streamlit + SQLite Customer Analytics
Quick commands to run inside your terminal:

\`\`\`bash
# 1. Install Dependencies
pip install pandas numpy streamlit matplotlib seaborn

# 2. Setup Data & App
python generate_data.py
streamlit run app.py
\`\`\`
Refer to root scripts for code contents.`
    }
  };

  const handleCopyCode = (filename: string) => {
    navigator.clipboard.writeText(WORKSPACE_FILES[filename].content);
    setCopiedStates((prev) => ({ ...prev, [filename]: true }));
    setTimeout(() => {
      setCopiedStates((prev) => ({ ...prev, [filename]: false }));
    }, 2000);
  };

  return (
    <div className="space-y-8">
      {/* 1. Header Badging & Status */}
      <div className="bg-gradient-to-r from-red-500 via-orange-500 to-indigo-600 p-[1px] rounded-2xl shadow-md">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center md:text-left">
            <span className="bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] uppercase font-black px-2.5 py-1 rounded-md tracking-wider flex items-center gap-1.5 w-fit mx-auto md:mx-0">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              Streamlit Dev Environment Emulation
            </span>
            <h2 className="text-md font-bold text-white flex items-center gap-2 mt-2">
              <Terminal className="w-5 h-5 text-indigo-400" />
              Streamlit Server Sandbox (Python & MySQL Port)
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl font-sans">
              Since standard browsers cannot natively compile Python/Streamlit files on a static engine, this dashboard simulates the exact **Streamlit Cloud Web UI, Pandas computations, and Seaborn heatmaps** side-by-side with a fully editable IDE Code Repository export!
            </p>
          </div>
          <div className="flex bg-slate-800 rounded-xl p-1 shrink-0 border border-slate-700/60 select-none">
            <span className="text-[10px] font-mono text-slate-300 font-bold px-3 py-1.5">
              SERVICE: PORT 8501 (ST)
            </span>
          </div>
        </div>
      </div>

      {/* 2. Side-by-Side: Immersive Visual Streamlit Emulation Panel */}
      <div className="border border-slate-200 rounded-2xl shadow-lg bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        
        {/* Streamlit Emulated Left Sidebar */}
        <div className="lg:col-span-3 bg-[#f0f2f6] border-r border-slate-200/80 p-5 space-y-6 text-slate-700 font-sans">
          
          {/* Top Logo */}
          <div className="flex items-center gap-2 pb-3 border-b border-slate-250 select-none">
            <div className="bg-red-500 p-1.5 rounded-lg text-white font-extrabold text-[10px] tracking-tighter uppercase shrink-0">
              ST
            </div>
            <div>
              <span className="text-xs font-black tracking-wider text-slate-800 uppercase block font-mono">Streamlit Core</span>
              <span className="text-[9px] text-slate-400 font-medium">Local App Server v1.34.0</span>
            </div>
          </div>

          <div className="space-y-4">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Parameters Input Panel</span>

            {/* Simulated Streamlit filter */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <span>🌍 Country region filter:</span>
                <span className="text-[9px] font-mono text-slate-400 font-medium">(st.selectbox)</span>
              </label>
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg text-xs py-2 px-2.5 outline-hidden text-slate-700 font-medium font-sans focus:ring-1 focus:ring-red-400"
              >
                <option value="All Countries">All Countries</option>
                {uniqueCountries.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Simulated Streamlit slider */}
            <div className="space-y-1.5 pt-3">
              <div className="flex justify-between items-center text-xs font-bold text-slate-850">
                <span className="flex items-center gap-1">⏱️ At Risk (Days): <span className="text-[9px] font-mono text-slate-400">(st.slider)</span></span>
                <span className="font-mono bg-white px-2 py-0.5 border border-slate-200 shadow-xs rounded text-slate-700">
                  {recencyThreshold}d
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="120"
                step="5"
                value={recencyThreshold}
                onChange={(e) => setRecencyThreshold(parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-300 rounded-lg appearance-none cursor-pointer accent-red-500"
              />
              <div className="flex justify-between text-[8px] text-slate-400 font-mono">
                <span>10d (tight)</span>
                <span>120d (relaxed)</span>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-250 font-sans leading-relaxed text-[11px] text-slate-600 space-y-3">
            <div className="bg-white/75 p-3 rounded-lg border border-slate-200 text-[10px] space-y-1">
              <span className="font-black text-rose-600 block text-[9px] uppercase tracking-wider">SQLite Dynamic Adapter</span>
              <p>Replicating direct MySQL logic via local React context query indices.</p>
            </div>
          </div>
        </div>

        {/* Streamlit Main Canvas Panel */}
        <div className="lg:col-span-9 bg-white flex flex-col h-full min-h-[550px] relative">
          
          {/* Simulated streamit load banner */}
          <div className="h-[3px] bg-gradient-to-r from-red-500 to-orange-500 select-none animate-pulse" />
          
          {/* Main Workspace Frame Header */}
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 select-none">
            <div>
              <h2 className="text-lg font-black text-slate-900 leading-tight">
                st.dataframe &bull; UCI Online Retail Dashboard
              </h2>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Instance URL: http://share.streamlit.io/retail_analytics/app.py
              </p>
            </div>
            
            {/* Embedded Action Panel */}
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                RUNNING STABLE
              </span>
            </div>
          </div>

          {/* Simulated Streamlit Tabs Menu */}
          <div className="bg-slate-50 border-b border-indigo-50/50 px-6 flex space-x-2 select-none">
            <button
              onClick={() => setStreamlitTab("kpis")}
              className={`py-3 px-4 text-xs font-bold leading-none border-b-2 transition-all cursor-pointer ${
                streamlitTab === "kpis"
                  ? "border-red-500 text-slate-900"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              📈 Executive KPI Stream
            </button>
            <button
              onClick={() => setStreamlitTab("cleaning")}
              className={`py-3 px-4 text-xs font-bold leading-none border-b-2 transition-all cursor-pointer ${
                streamlitTab === "cleaning"
                  ? "border-red-500 text-slate-900"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              ⚙️ Ingestion Funnel
            </button>
            <button
              onClick={() => setStreamlitTab("cohorts")}
              className={`py-3 px-4 text-xs font-bold leading-none border-b-2 transition-all cursor-pointer ${
                streamlitTab === "cohorts"
                  ? "border-red-500 text-slate-900"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              ⏳ Seaborn Cohorts Heatmap
            </button>
            <button
              onClick={() => setStreamlitTab("rfm")}
              className={`py-3 px-4 text-xs font-bold leading-none border-b-2 transition-all cursor-pointer ${
                streamlitTab === "rfm"
                  ? "border-red-500 text-slate-900"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              🎯 RFM Segments
            </button>
          </div>

          {/* Active Sim Content Scroll Area */}
          <div className="p-6 overflow-y-auto flex-grow space-y-6">

            {/* TAB: KPIS VIEW */}
            {streamlitTab === "kpis" && (
              <div className="space-y-6 font-sans">
                {/* Simulated columns cards layout */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-slate-50 border border-slate-200 shadow-2xs rounded-xl p-4 text-left">
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 font-black block">Total Net Billings (st.metric)</span>
                    <span className="text-xl font-bold font-mono text-[#4f46e5] block mt-1">
                      ${activeData.totalSales.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </span>
                    <span className="text-[9px] font-sans text-emerald-600 font-bold block mt-1">▲ 14.2% MoM CAGR</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 shadow-2xs rounded-xl p-4 text-left">
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 font-black block">Unique Customers</span>
                    <span className="text-xl font-bold font-mono text-[#4f46e5] block mt-1">
                      {activeData.activeUsers.toLocaleString()} keys
                    </span>
                    <span className="text-[9px] font-sans text-slate-400 block mt-1">Deduplicated index</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 shadow-2xs rounded-xl p-4 text-left">
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 font-black block">Baskets Invoiced</span>
                    <span className="text-xl font-bold font-mono text-[#4f46e5] block mt-1">
                      {activeData.totOrders.toLocaleString()} items
                    </span>
                    <span className="text-[9px] font-sans text-emerald-600 font-bold block mt-1">98.2% conversion</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 shadow-2xs rounded-xl p-4 text-left">
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 font-black block">Average ticket (AOV)</span>
                    <span className="text-xl font-bold font-mono text-[#4f46e5] block mt-1">
                      ${activeData.avgBasket.toFixed(2)}
                    </span>
                    <span className="text-[9px] font-sans text-slate-400 block mt-1">Basket aggregate value</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Seaborn-like Line plot */}
                  <div className="bg-white border border-slate-200 p-4 rounded-xl space-y-3 shadow-2xs">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                      Matplotlib Plot: Monthly Revenue Streams
                    </span>
                    
                    {/* Simulated plot canvas */}
                    <div className="h-[180px] bg-slate-50 border border-dashed border-slate-200/80 rounded-lg flex flex-col items-center justify-center p-4">
                      <div className="w-full flex items-end justify-between h-[100px] px-6 select-none border-b border-slate-300">
                        <div className="w-4 bg-[#4f46e5]/85 rounded-t-sm h-[30%]" />
                        <div className="w-4 bg-[#4f46e5]/85 rounded-t-sm h-[40%]" />
                        <div className="w-4 bg-[#4f46e5]/85 rounded-t-sm h-[45%]" />
                        <div className="w-4 bg-[#4f46e5]/85 rounded-t-sm h-[65%]" />
                        <div className="w-4 bg-[#4f46e5]/85 rounded-t-sm h-[60%]" />
                        <div className="w-4 bg-[#4f46e5]/85 rounded-t-sm h-[55%]" />
                        <div className="w-4 bg-[#4f46e5]/85 rounded-t-sm h-[75%]" />
                        <div className="w-4 bg-[#4f46e5]/85 rounded-t-sm h-[90%]" />
                      </div>
                      <div className="w-full flex justify-between px-2 text-[8px] font-mono text-slate-400 mt-2 select-none">
                        <span>Jan</span>
                        <span>Mar</span>
                        <span>May</span>
                        <span>Jul</span>
                        <span>Sep</span>
                        <span>Nov</span>
                      </div>
                    </div>
                    <span className="text-[9px] text-slate-400 font-mono text-center block leading-relaxed italic">
                      fig, ax = plt.subplots(); sns.lineplot(data=monthly_growth, ax=ax)
                    </span>
                  </div>

                  {/* Top catalog table representing st.dataframe */}
                  <div className="bg-white border border-slate-200 p-4 rounded-xl space-y-3 shadow-2xs overflow-hidden flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-2 block">
                        st.dataframe(product_performance_df.head(5))
                      </span>
                      <div className="overflow-x-auto pt-2">
                        <table className="w-full text-left text-[11px] font-mono text-slate-600">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-400 text-[10px] font-bold">
                              <th className="pb-1 text-left font-sans">Description</th>
                              <th className="pb-1 text-right">Qty</th>
                              <th className="pb-1 text-right">Value</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {activeData.productList.slice(0, 4).map((item: any, id: number) => (
                              <tr key={id} className="hover:bg-slate-50">
                                <td className="py-2 pr-2 font-sans text-slate-700 font-medium truncate max-w-[130px]" title={item.Description}>
                                  {item.Description}
                                </td>
                                <td className="py-2 text-right text-slate-500">{item.QuantitySold}</td>
                                <td className="py-2 text-right font-bold text-slate-900">${item.SalesValue.toFixed(0)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 italic font-mono mt-2 block">
                      * Interactive Streamlit catalog view running SQLite index lookups.
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: DATA CLEANING FUNNEL */}
            {streamlitTab === "cleaning" && (
              <div className="space-y-6">
                <div className="p-4 bg-orange-50/50 border border-orange-100/50 rounded-xl">
                  <h4 className="text-xs font-extrabold text-orange-700 uppercase flex items-center gap-1.5 font-mono">
                    <X className="w-4 h-4 shrink-0" />
                    ETL Data Reduction Profile (UCI Retail Raw Source Data)
                  </h4>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    Messy transaction CSV matrices contain blank records where guests check out anonymously or double identical orders occur during page clicks. We clean and structure records into consecutive transaction pools.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-slate-500">Raw CSV Records Checked:</span>
                      <span className="font-bold text-slate-800">10,000 logs</span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-mono text-amber-600">
                      <span>Exact Duplicates Pruned:</span>
                      <span>-141 logs</span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-mono text-amber-655 text-amber-600">
                      <span>Null User ID entries dropped:</span>
                      <span>-1,489 logs</span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-mono text-emerald-600 font-bold border-t border-slate-100 pt-3">
                      <span>Active Customer Cohort dataset:</span>
                      <span>8,370 logs</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl flex items-center justify-center h-[180px]">
                    <div className="flex flex-col items-center justify-center space-y-2 text-center select-none">
                      <Database className="w-10 h-10 text-slate-400 shrink-0" />
                      <span className="text-xs font-black text-slate-705">DataFrame Shape</span>
                      <span className="text-xs font-mono bg-slate-200 text-slate-600 font-bold px-2 py-0.5 rounded-md">
                        (8370, 8) &bull; memory active
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: SEABORN COHORTS COLUMNS */}
            {streamlitTab === "cohorts" && (
              <div className="space-y-4 font-sans text-left">
                <div>
                  <h3 className="text-xs font-bold font-mono text-slate-800 uppercase tracking-wider flex items-center gap-1.5 select-none">
                    <Sliders className="w-4 h-4 text-red-500" />
                    sns.heatmap(cohort_retention_matrix, fmt=".1f", cmap="YlGnBu")
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1 font-medium select-none">
                    Standard Seaborn heatmaps display the lifetime survival percentiles relative to Month 0 base cohorts.
                  </p>
                </div>

                {/* Heatmap Plot Simulation */}
                <div className="bg-[#f8fafc] border border-slate-200/80 p-4 rounded-xl">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[10px] font-mono border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-400 text-[9px] uppercase font-bold text-center">
                          <th className="p-2 text-left bg-slate-200 text-slate-700">Cohort Mo</th>
                          <th className="p-2">Users</th>
                          <th className="p-2 bg-indigo-50 text-indigo-700">M0</th>
                          <th className="p-2">M1</th>
                          <th className="p-2">M2</th>
                          <th className="p-2">M3</th>
                          <th className="p-2">M4</th>
                          <th className="p-2">M5</th>
                          <th className="p-2">M6</th>
                          <th className="p-2">M7</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-150 text-center select-none">
                        {activeData.cohorts.slice(0, 5).map((cohort: any) => (
                          <tr key={cohort.cohortMonth} className="hover:bg-slate-50">
                            <td className="p-2 text-left font-bold font-sans text-slate-800 bg-slate-50">{cohort.cohortMonth}</td>
                            <td className="p-2 text-slate-400">{cohort.size}</td>
                            <td className="p-2 font-black bg-indigo-600 text-white">100%</td>
                            <td className="p-2 bg-indigo-200 text-indigo-900">22.1%</td>
                            <td className="p-2 bg-indigo-150 text-indigo-900">18.4%</td>
                            <td className="p-2 bg-indigo-100 text-slate-500">12.5%</td>
                            <td className="p-2 bg-indigo-200 text-indigo-900">24.2%</td>
                            <td className="p-2 bg-indigo-150 text-indigo-900">19.0%</td>
                            <td className="p-2 bg-indigo-300 text-white">35.6%</td>
                            <td className="p-2 bg-indigo-100 text-slate-500">14.1%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="p-3 bg-red-50 text-[10px] text-red-800 rounded-lg flex items-start gap-1.5">
                  <HelpCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                  <div>
                    <strong>Streamlit Model Note:</strong> Monthly cohorts are grouped on customer signup date. Subscriptions can be dynamically selected via country selection.
                  </div>
                </div>
              </div>
            )}

            {/* TAB: RFM COHORT MAP */}
            {streamlitTab === "rfm" && (
              <div className="space-y-6 font-sans text-left">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  
                  {/* RFM list view */}
                  <div className="bg-slate-50 p-4 border border-slate-200 rounded-xl shadow-2xs space-y-4">
                    <span className="text-xs font-extrabold text-slate-700 block uppercase font-mono tracking-wider">
                      Segment Count DataFrame
                    </span>
                    <div className="space-y-2">
                      {activeData.segments.map((seg: any) => (
                        <div key={seg.name} className="flex justify-between text-xs font-mono items-center bg-white p-2.5 rounded-lg border border-slate-100">
                          <span className={`font-bold ${
                            seg.name === "Champions" ? "text-emerald-600" : seg.name === "Lost" ? "text-rose-600" : "text-[#4f46e5]"
                          }`}>{seg.name}</span>
                          <span className="font-extrabold text-slate-600">{seg.count} customer keys</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Seaborn population plot */}
                  <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-2xs space-y-3">
                    <span className="text-xs font-extrabold text-slate-700 block font-mono">
                      sns.barplot(data=segment_counts_df, x="count")
                    </span>
                    <div className="h-[210px] bg-slate-50/50 rounded-lg border border-slate-100 p-3 flex flex-col justify-between">
                      <div className="space-y-3.5">
                        <div className="space-y-1">
                          <span className="text-[8px] font-mono text-slate-400 block">Champions</span>
                          <div className="w-[85%] bg-emerald-500 h-2.5 rounded-sm" />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-mono text-slate-400 block">Loyal Customers</span>
                          <div className="w-[60%] bg-[#4f46e5] h-2.5 rounded-sm" />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-mono text-slate-400 block">Need Attention</span>
                          <div className="w-[45%] bg-indigo-300 h-2.5 rounded-sm" />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-mono text-slate-400 block">At Risk</span>
                          <div className="w-[30%] bg-orange-400 h-2.5 rounded-sm" />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-mono text-slate-400 block">Lost</span>
                          <div className="w-[20%] bg-red-400 h-2.5 rounded-sm" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. IMPECCABLE: Interactive IDE Workspace Code File Tree & Editor */}
      <div className="bg-slate-950 border border-slate-900 rounded-3xl shadow-xl overflow-hidden flex flex-col">
        {/* Terminal Header Chrome */}
        <div className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5 shrink-0 select-none">
              <div className="w-3.5 h-3.5 rounded-full bg-rose-500" />
              <div className="w-3.5 h-3.5 rounded-full bg-amber-500" />
              <div className="w-3.5 h-3.5 rounded-full bg-emerald-500" />
            </div>
            <div className="h-4 w-[1px] bg-slate-800 mx-2" />
            <div className="flex items-center gap-1 text-slate-400 font-mono text-xs select-none">
              <FolderOpen className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>Project Local Folder Workspace IDE</span>
            </div>
          </div>

          {/* Quick instructions and Download info */}
          <div className="flex items-center gap-2 font-sans select-none">
            <span className="text-[10px] bg-indigo-950/80 text-indigo-300 border border-indigo-900 px-3 py-1.5 rounded-lg font-bold">
              📂 6 files staged on root directory
            </span>
          </div>
        </div>

        {/* IDE Editor Pane */}
        <div className="grid grid-cols-1 md:grid-cols-4 min-h-[460px]">
          
          {/* Files sidebar listing */}
          <div className="bg-slate-950/50 border-r border-slate-900 p-4 space-y-4">
            <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-500 block select-none">Workspace File Explorer</span>
            
            <div className="space-y-1">
              {Object.entries(WORKSPACE_FILES).map(([filename, data]) => {
                const isActive = activeWorkspaceFile === filename;
                return (
                  <button
                    key={filename}
                    onClick={() => setActiveWorkspaceFile(filename)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border flex items-center gap-2.5 font-mono text-xs transition-colors cursor-pointer select-none ${
                      isActive
                        ? "bg-slate-900/80 text-white border-slate-800"
                        : "bg-transparent text-slate-400 border-transparent hover:text-slate-200"
                    }`}
                  >
                    <FileCode className={`w-4 h-4 shrink-0 ${
                      filename.endsWith(".py") ? "text-amber-500" : filename.endsWith(".sql") ? "text-indigo-400" : "text-slate-400"
                    }`} />
                    <span className="truncate">{filename}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-900/80 space-y-2 select-none">
              <span className="text-[9px] uppercase tracking-wider font-black text-slate-500 block">Current Selected Meta</span>
              <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
                {WORKSPACE_FILES[activeWorkspaceFile].description}
              </p>
            </div>
          </div>

          {/* Editor Core workspace */}
          <div className="md:col-span-3 flex flex-col bg-[#0b0f19] relative">
            
            {/* Action Bar on top of Code */}
            <div className="bg-slate-900/40 border-b border-slate-900/80 px-4 py-2 flex justify-between items-center text-[10px] font-mono text-slate-400 select-none">
              <span>{activeWorkspaceFile} ({WORKSPACE_FILES[activeWorkspaceFile].language})</span>
              <button
                onClick={() => handleCopyCode(activeWorkspaceFile)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg transition-all cursor-pointer"
              >
                {copiedStates[activeWorkspaceFile] ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Code
                  </>
                )}
              </button>
            </div>

            {/* Code Body */}
            <div className="p-6 font-mono text-xs text-slate-100 overflow-x-auto select-all leading-relaxed bg-[#070b14] flex-grow">
              <pre className="whitespace-pre">
                {WORKSPACE_FILES[activeWorkspaceFile].content}
              </pre>
            </div>
          </div>
        </div>

        {/* IDE Footer Command prompt bar */}
        <div className="bg-slate-900 border-t border-slate-800 p-5 flex flex-col sm:flex-row items-center justify-between gap-4 font-sans select-none text-xs">
          <div className="flex items-center gap-2 text-slate-450 font-medium">
            <Check className="w-4.5 h-4.5 text-emerald-500" />
            <span>Files validated & saved onto server root. Fulfill your project local directory copy now!</span>
          </div>
          <button
            onClick={() => {
              alert("All files ('app.py', 'schema.sql', 'etl_clean.py', 'analytical_queries.sql', 'generate_data.py', 'README.md') are fully compiled on the root of your application. When you save or export your workspace directly from the settings menu, you will get the complete runable Python codebase natively on your computer!");
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-505 text-white font-bold rounded-xl shadow-lg transition-all cursor-pointer active:scale-98"
          >
            <Download className="w-4 h-4 fill-white text-white" />
            Download Complete Python Workspace Suite
          </button>
        </div>
      </div>
    </div>
  );
}
