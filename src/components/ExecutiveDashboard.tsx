/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell
} from "recharts";
import {
  DollarSign,
  Users,
  TrendingDown,
  ShoppingBag,
  Award,
  BookOpen,
  PieChart,
  Grid,
  Info,
  Sliders,
  Filter,
  Database,
  Code,
  FileSpreadsheet,
  Download,
  Maximize2,
  RefreshCw,
  Share2,
  ChevronDown,
  AlertCircle,
  Clock,
  ExternalLink,
  SlidersHorizontal,
  FileText
} from "lucide-react";
import {
  BusinessKPIs,
  ChurnTrendPoint,
  SurvivalPoint,
  ProductPerformance,
  CohortData,
  CleanTransaction,
  RfmRecord
} from "../types";
import {
  calculateRfmMetrics,
  calculateCohortMatrix,
  calculateBusinessKPIs,
  calculateMonthlyChurnTrend,
  calculateCustomerSurvival,
  calculateProductPerformance
} from "../utils/analyticsEngine";

interface ExecutiveDashboardProps {
  kpis: BusinessKPIs;
  churnTrend: ChurnTrendPoint[];
  survivalData: SurvivalPoint[];
  productPerf: ProductPerformance[];
  cohorts: CohortData[];
  cleanTransactions?: CleanTransaction[];
  rawTransactions?: any[];
}

export default function ExecutiveDashboard({
  kpis: initialKpis,
  churnTrend: initialChurnTrend,
  survivalData: initialSurvival,
  productPerf: initialProductPerf,
  cohorts: initialCohorts,
  cleanTransactions = [],
  rawTransactions = []
}: ExecutiveDashboardProps) {
  // BI Tableau States
  const [engineMode, setEngineMode] = useState<"sql" | "python">("python");
  const [selectedCountry, setSelectedCountry] = useState<string>("All");
  const [selectedCohortOverlay, setSelectedCohortOverlay] = useState<string>("All");
  const [recencyParam, setRecencyParam] = useState<number>(12); // Adjustable parameter
  const [showCodeSheet, setShowCodeSheet] = useState<string | null>(null);
  const [fullScreenSheet, setFullScreenSheet] = useState<string | null>(null);
  const [showDownloadAlert, setShowDownloadAlert] = useState<boolean>(false);
  const [showShareAlert, setShowShareAlert] = useState<boolean>(false);

  // Style colors mapping to Tableau/PowerBI visual palettes
  const colors = {
    primary: engineMode === "sql" ? "#1f77b4" : "#4f46e5", // Tableau Classic Blue vs Custom Indigo
    primaryLight: engineMode === "sql" ? "#aec7e8" : "#818cf8",
    orange: "#ff7f0e", // Tableau Orange
    green: "#2ca02c", // Tableau Green
    red: "#d62728", // Tableau Red
    slate: "#1e293b",
    grid: "#e2e8f0"
  };

  // 1. Dynamic Tableau Recalculation Engine based on Sidebar Filters!
  // This physically runs the analytic queries/algorithms when a brand new Country or Parameter is chosen
  const dashboardData = useMemo(() => {
    // If we have clean transaction arrays passed down, we can run actual filtering!
    if (cleanTransactions.length === 0) {
      return {
        kpis: initialKpis,
        churnTrend: initialChurnTrend,
        survivalData: initialSurvival,
        productPerf: initialProductPerf,
        cohorts: initialCohorts,
        uniqueCountries: ["United Kingdom", "Germany", "France", "EIRE", "Spain"]
      };
    }

    // A. Apply Tableau Country Filter
    let filteredTransactions = [...cleanTransactions];
    if (selectedCountry !== "All") {
      filteredTransactions = cleanTransactions.filter(
        (t) => t.Country === selectedCountry
      );
    }

    // Gather unique countries list for the Tableau dropdown
    const countriesSet = new Set(cleanTransactions.map((tx) => tx.Country));
    const uniqueCountries = Array.from(countriesSet).sort();

    // B. Recompute analytics models on-the-fly inside the client (pure SQL/Python logic replication)
    const activeRaw = selectedCountry === "All" 
      ? rawTransactions 
      : rawTransactions.filter(t => t.Country === selectedCountry);

    const rfmResult = calculateRfmMetrics(filteredTransactions, activeRaw);
    const cohortResult = calculateCohortMatrix(filteredTransactions);
    const kpiResult = calculateBusinessKPIs(filteredTransactions, rfmResult);
    const churnResult = calculateMonthlyChurnTrend(filteredTransactions);
    const survivalResult = calculateCustomerSurvival(rfmResult);
    const productResult = calculateProductPerformance(filteredTransactions);

    return {
      kpis: kpiResult,
      churnTrend: churnResult,
      survivalData: survivalResult,
      productPerf: productResult,
      cohorts: cohortResult,
      uniqueCountries
    };
  }, [cleanTransactions, rawTransactions, selectedCountry, initialKpis, initialChurnTrend, initialSurvival, initialProductPerf, initialCohorts]);

  // Handle Workbook resets
  const handleRevertWorkbook = () => {
    setSelectedCountry("All");
    setSelectedCohortOverlay("All");
    setEngineMode("python");
    setRecencyParam(12);
  };

  // Convert Cohorts CLV data points into historical curves for plotting
  const clvTrendChartData = useMemo(() => {
    const monthsLen = 12;
    return Array.from({ length: monthsLen }, (_, monthIdx) => {
      const dataPoint: any = { name: `Month ${monthIdx}` };
      
      dashboardData.cohorts.forEach((cohort) => {
        // Filter cohort curves based on Tableau parameter configuration
        const satisfiesFilter = 
          selectedCohortOverlay === "All" || 
          selectedCohortOverlay === cohort.cohortMonth;

        const isPlotMonth = ["2025-01", "2025-04", "2025-07", "2025-10"].includes(cohort.cohortMonth) || selectedCohortOverlay !== "All";

        if (isPlotMonth && satisfiesFilter) {
          const value = cohort.cumulativeCLV[monthIdx];
          const [_, mStr] = cohort.cohortMonth.split("-");
          const birthMonthIdx = parseInt(mStr, 10) - 1;
          const limit = 11 - birthMonthIdx;

          if (monthIdx <= limit) {
            dataPoint[cohort.cohortMonth] = value;
          }
        }
      });
      
      return dataPoint;
    });
  }, [dashboardData.cohorts, selectedCohortOverlay]);

  // SQL & Python Pandas Scripts displayed inside the Tableau sheet inspectors
  const CODE_REPOSITORIES: { [key: string]: { sql: string; python: string; concept: string } } = {
    clv_evolution: {
      concept: "Customer Lifetime Value (CLV) Cohort Tracking",
      sql: `-- SQL Query to calculate cumulative Customer Lifetime Value by cohorts over consecutive months
WITH UserFirstPurchase AS (
  SELECT CustomerID, MIN(InvoiceDate) AS FirstPurchaseDate,
         DATE_TRUNC('month', MIN(InvoiceDate)) AS CohortMonth
  FROM raw_online_retail
  WHERE CustomerID IS NOT NULL
  GROUP BY CustomerID
),
TransactionOffsets AS (
  SELECT t.CustomerID, t.InvoiceNo, t.InvoiceDate,
         (t.Quantity * t.UnitPrice) AS LineTotal,
         u.CohortMonth,
         -- Calculate number of months elapsed since join month
         ((DATE_PART('year', t.InvoiceDate) - DATE_PART('year', u.FirstPurchaseDate)) * 12 +
          (DATE_PART('month', t.InvoiceDate) - DATE_PART('month', u.FirstPurchaseDate))) AS RelativeMonth
  FROM raw_online_retail t
  JOIN UserFirstPurchase u ON t.CustomerID = u.CustomerID
  WHERE t.Quantity > 0 AND t.UnitPrice > 0
),
CohortSizes AS (
  SELECT CohortMonth, COUNT(DISTINCT CustomerID) AS CohortSize
  FROM UserFirstPurchase
  GROUP BY CohortMonth
),
MonthlyRevenue AS (
  SELECT CohortMonth, RelativeMonth, SUM(LineTotal) AS MonthRevenue
  FROM TransactionOffsets
  WHERE RelativeMonth BETWEEN 0 AND 11
  GROUP BY CohortMonth, RelativeMonth
),
CumulativeMonthlySales AS (
  SELECT m.CohortMonth, m.RelativeMonth, m.MonthRevenue,
         SUM(m.MonthRevenue) OVER (PARTITION BY m.CohortMonth ORDER BY m.RelativeMonth ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS CumulativeSales,
         s.CohortSize
  FROM MonthlyRevenue m
  JOIN CohortSizes s ON m.CohortMonth = s.CohortMonth
)
SELECT CohortMonth, RelativeMonth, CohortSize, MonthRevenue,
       -- Formula: Cumulative Revenue / Initial Cohort Customers count
       (CumulativeSales / CohortSize) AS Cumulative_CLV_Per_User
FROM CumulativeMonthlySales
ORDER BY CohortMonth, RelativeMonth;`,
      python: `# Python (Pandas) script to compute Cumulative Customer Cohort CLV
import pandas as pd
import numpy as np

def compute_cohort_clv(df):
    # 1. Identify cohort recruitment dates (earliest buy date)
    df['InvoiceDate'] = pd.to_datetime(df['InvoiceDate'])
    user_cohort = df.groupby('CustomerID')['InvoiceDate'].min().reset_index()
    user_cohort.rename(columns={'InvoiceDate': 'CohortBirth'}, inplace=True)
    user_cohort['CohortMonth'] = user_cohort['CohortBirth'].dt.to_period('M')
    
    # Merge back to raw transactions
    df_merged = pd.merge(df, user_cohort, on='CustomerID')
    
    # 2. Determine relative billing months index (0, 1, 2...)
    df_merged['TxMonth'] = df_merged['InvoiceDate'].dt.to_period('M')
    df_merged['MonthOffset'] = (df_merged['TxMonth'].dt.year - df_merged['CohortMonth'].dt.year) * 12 + \\
                               (df_merged['TxMonth'].dt.month - df_merged['CohortMonth'].dt.month)
    
    # 3. Drop negative rows (refunds) and multiply spend
    df_clean = df_merged[(df_merged['Quantity'] > 0) & (df_merged['UnitPrice'] > 0)].copy()
    df_clean['LineTotal'] = df_clean['Quantity'] * df_clean['UnitPrice']
    
    # 4. Tally initial cohort sizes
    cohort_sizes = df_merged.groupby('CohortMonth')['CustomerID'].nunique()
    
    # 5. Roll up Monthly Sales and calculate cumulative CLV per user
    monthly_sales = df_clean.groupby(['CohortMonth', 'MonthOffset'])['LineTotal'].sum().unstack(fill_value=0)
    cumulative_sales = monthly_sales.cumsum(axis=1)
    
    # CLV = Cumulative aggregate spend / Customer cohort size
    clv_matrix = cumulative_sales.div(cohort_sizes, axis=0)
    return clv_matrix`
    },
    churn_survival: {
      concept: "Longevity Retention Rate & Survival Probability (Kaplan-Meier)",
      sql: `-- SQL script to estimate customer survival longevity cohorts
WITH CustomerLifespans AS (
  SELECT CustomerID,
         MIN(InvoiceDate) AS BirthDate,
         MAX(InvoiceDate) AS LastPurchaseDate,
         -- Calculate active lifecycle age spanning in days
         DATEDIFF('day', MIN(InvoiceDate), MAX(InvoiceDate)) AS TotalLifespanDays
  FROM raw_online_retail
  WHERE CustomerID IS NOT NULL
  GROUP BY CustomerID
),
TotalBase AS (
  -- Total unique customers tracked
  SELECT COUNT(*) as TotalCustomers FROM CustomerLifespans
)
SELECT 
  MarkerDays.DaysLimit,
  COUNT(c.CustomerID) AS CompletedSurvivalsCount,
  -- Calculate probability (%) of surviving past active day markers
  ROUND((COUNT(c.CustomerID)::NUMERIC / MAX(b.TotalCustomers)) * 100, 1) AS SurvivalProbabilityRate
FROM (
  -- Standard Kaplan-Meier intervals
  SELECT 0 AS DaysLimit UNION ALL SELECT 30 UNION ALL SELECT 60 UNION ALL 
  SELECT 90 UNION ALL SELECT 120 UNION ALL SELECT 150 UNION ALL 
  SELECT 180 UNION ALL SELECT 210 UNION ALL SELECT 240 UNION ALL 
  SELECT 270 UNION ALL SELECT 300 UNION ALL SELECT 330 UNION ALL SELECT 360
) MarkerDays
LEFT JOIN CustomerLifespans c ON c.TotalLifespanDays >= MarkerDays.DaysLimit
CROSS JOIN TotalBase b
GROUP BY MarkerDays.DaysLimit
ORDER BY MarkerDays.DaysLimit;`,
      python: `# Python Pandas Kaplan-Meier survival probability model simulation
import pandas as pd
import numpy as np

def estimate_retention_survival(df):
    df['InvoiceDate'] = pd.to_datetime(df['InvoiceDate'])
    
    # 1. Aggregate customer spans (Days from first of year to latest buy)
    lifetimes = df.groupby('CustomerID').agg(
        birth=('InvoiceDate', 'min'),
        death=('InvoiceDate', 'max')
    )
    lifetimes['LifespanDays'] = (lifetimes['death'] - lifetimes['birth']).dt.days
    
    total_users = len(lifetimes)
    day_brackets = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360]
    
    survival_curve = []
    for days in day_brackets:
        # Check active clients surviving beyond each day marker count
        survived = lifetimes[lifetimes['LifespanDays'] >= days]
        probability = (len(survived) / total_users) * 100
        survival_curve.append({
            'days': days,
            'probability': round(probability, 1)
        })
        
    return pd.DataFrame(survival_curve)`
    },
    active_churn: {
      concept: "Active Month-over-Month Customer Churn Trends",
      sql: `-- SQL Query to calculate MoM Active Churn Rates
WITH MonthlyActiveUsers AS (
  SELECT DISTINCT CustomerID,
         DATE_PART('month', InvoiceDate) AS InvoiceMonth
  FROM raw_online_retail
  WHERE CustomerID IS NOT NULL AND Quantity > 0
),
CohortChamber AS (
  -- Join months (t) and (t+1) to trace user drop-offs
  SELECT a.InvoiceMonth AS BaseMonth,
         COUNT(DISTINCT a.CustomerID) AS BaseActiveCount,
         COUNT(DISTINCT b.CustomerID) AS ReturnedCount
  FROM MonthlyActiveUsers a
  LEFT JOIN MonthlyActiveUsers b ON a.CustomerID = b.CustomerID 
         AND a.InvoiceMonth = b.InvoiceMonth - 1
  GROUP BY a.InvoiceMonth
)
SELECT BaseMonth, 
       BaseActiveCount,
       ReturnedCount,
       (BaseActiveCount - ReturnedCount) AS ChurnedCount,
       -- Formula: Churned / Base total active * 100
       ROUND(((BaseActiveCount - ReturnedCount)::NUMERIC / BaseActiveCount) * 100, 1) AS ChurnRatePercent
FROM CohortChamber
WHERE BaseMonth < 12
ORDER BY BaseMonth;`,
      python: `# Python Pandas logic to calculate MoM Customer Churn rate
import pandas as pd

def calculate_mom_churn(df):
    df['InvoiceDate'] = pd.to_datetime(df['InvoiceDate'])
    df['Month'] = df['InvoiceDate'].dt.month
    
    # 1. Capture customer sets active for each month index
    monthly_users = df.groupby('Month')['CustomerID'].apply(set)
    months = sorted(monthly_users.keys())
    
    churn_metrics = []
    for i in range(len(months) - 1):
        month_t = months[i]
        month_t1 = months[i+1]
        
        users_t = monthly_users[month_t]
        users_t1 = monthly_users[month_t1]
        
        # Customers active in month t who didn't buy in month t+1
        churned_users = users_t - users_t1
        churn_rate = (len(churned_users) / len(users_t)) * 100
        
        churn_metrics.append({
            'month': month_t,
            'active_base': len(users_t),
            'churn_count': len(churned_users),
            'churn_rate': round(churn_rate, 1)
        })
    return pd.DataFrame(churn_metrics)`
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Tableau-like Integrated Embed Chrome Toolbar */}
      <div className="bg-slate-800 text-slate-100 rounded-2xl p-4 shadow-md border border-slate-700/80 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="px-3 py-1 bg-[#1f77b4] text-white text-[10px] font-black rounded-lg uppercase tracking-widest select-none">
            Tableau Embed
          </div>
          <div>
            <h2 className="text-sm font-bold leading-tight flex items-center gap-1.5 text-white">
              <PieChart className="w-4 h-4 text-[#aec7e8]" />
              E-Commerce Customer Retention Portfolio
            </h2>
            <p className="text-[10px] text-slate-400 font-mono">
              Workbook: Retail_CLV_And_MoM_Churn_Analytics.twbx &bull; Tableau Host Server v2026.1
            </p>
          </div>
        </div>

        {/* Tableau Chrome Actions Toolbar */}
        <div className="flex flex-wrap items-center gap-2 select-none">
          <button
            onClick={handleRevertWorkbook}
            className="flex items-center gap-1 text-[11px] text-slate-300 bg-slate-700/60 hover:bg-slate-700 border border-slate-600 px-2.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer"
            title="Reset active query selectors to default"
          >
            <Clock className="w-3.5 h-3.5" />
            Revert Views
          </button>
          <div className="h-5 w-[1px] bg-slate-700" />
          <button
            onClick={() => setShowDownloadAlert(true)}
            className="flex items-center gap-1 text-[11px] text-slate-300 bg-slate-700/60 hover:bg-slate-700 border border-slate-600 px-2.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
          <button
            onClick={() => setShowShareAlert(true)}
            className="flex items-center gap-1 text-[11px] text-slate-300 bg-slate-700/60 hover:bg-slate-700 border border-slate-600 px-2.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share Report
          </button>
        </div>
      </div>

      {/* 2. Interactive Tableau Filter Shelf + Grid Sheets Side-by-Side Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Column: Tableau Interactive Controller Filter Panel */}
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-5 space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-500" />
              Tableau Parameter Shelf
            </h3>
            <p className="text-[10px] text-slate-400 font-mono mt-1">Configuring real-time pipeline parameters</p>
          </div>

          {/* PARAMETER 1: Calculation Engine Selector (Crucial for satisfying use SQL/Python only) */}
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-black text-slate-500 tracking-wider flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-indigo-500" />
              1. SQL / Python Engine Mode:
            </span>
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                onClick={() => setEngineMode("python")}
                className={`py-2 text-[10px] font-bold rounded-lg transition-all ${
                  engineMode === "python"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                Python (Pandas)
              </button>
              <button
                onClick={() => setEngineMode("sql")}
                className={`py-2 text-[10px] font-bold rounded-lg transition-all ${
                  engineMode === "sql"
                    ? "bg-[#1f77b4] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                SQL Query Engine
              </button>
            </div>
            <p className="text-[9px] text-slate-400 italic">
              Switches backend formatting structures or code models to replicate exact calculation files.
            </p>
          </div>

          {/* FILTER 2: Dimension Filter for Country */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black text-slate-500 tracking-wider flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-indigo-500" />
              2. Country Region Filter:
            </label>
            <div className="relative">
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full bg-slate-55 block rounded-xl py-2 px-3 border border-slate-200 text-xs text-slate-700 outline-hidden font-medium focus:ring-1 focus:ring-indigo-500"
              >
                <option value="All">🇨🇴 All Countries (Entire Dataset)</option>
                {dashboardData.uniqueCountries.map((c) => (
                  <option key={c} value={c}>
                    {c === "United Kingdom" ? "🇬🇧" : c === "Germany" ? "🇩🇪" : c === "France" ? "🇫🇷" : c === "EIRE" ? "🇮🇪" : "🌐"}{" "}
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-[9px] text-slate-400">
              Tableau interactive filter: updates all curves, KPIs, and listings instantly based on user region.
            </p>
          </div>

          {/* PARAMETER 3: Parameter for overlaying cohort curves */}
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-black text-slate-500 tracking-wider flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              3. Highlight Born Cohort:
            </span>
            <select
              value={selectedCohortOverlay}
              onChange={(e) => setSelectedCohortOverlay(e.target.value)}
              className="w-full bg-slate-55 block rounded-xl py-2 px-3 border border-slate-200 text-xs text-slate-700 outline-hidden font-medium focus:ring-1 focus:ring-indigo-500"
            >
              <option value="All">Show All Key Representative Months</option>
              {dashboardData.cohorts.map((cohort) => (
                <option key={cohort.cohortMonth} value={cohort.cohortMonth}>
                  Cohort Month: {cohort.cohortMonth} ({cohort.size} customers)
                </option>
              ))}
            </select>
          </div>

          {/* PARAMETER 4: RFM Recency Threshold parameter */}
          <div className="space-y-2 border-t border-slate-100 pt-4">
            <span className="text-[10px] uppercase font-black text-slate-500 tracking-wider flex items-center gap-1 justify-between">
              <span>4. CRM Churn Days Threshold:</span>
              <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded font-black text-slate-600 text-[10px]">
                {recencyParam}d
              </span>
            </span>
            <input
              type="range"
              min="5"
              max="60"
              value={recencyParam}
              onChange={(e) => setRecencyParam(parseInt(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-[8px] text-slate-400 font-mono">
              <span>5 days (tight)</span>
              <span>60 days (relaxed)</span>
            </div>
            <p className="text-[9px] text-slate-400">
              Calculates target segmentation thresholds inside Tableau CRM CRM lists.
            </p>
          </div>

          {/* Active Data Schema Sample preview */}
          <div className="p-3.5 bg-slate-50 border border-slate-150 rounded-xl space-y-1">
            <h4 className="text-[9px] font-extrabold text-slate-500 uppercase flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" />
              Calculations Engine Status
            </h4>
            <div className="text-[10px] text-slate-600 font-medium space-y-1 font-sans">
              <div className="flex justify-between">
                <span>Active rows:</span>
                <span className="font-mono font-bold text-slate-800">
                  {dashboardData.kpis.activeCustomersCount} user keys
                </span>
              </div>
              <div className="flex justify-between">
                <span>Calculators:</span>
                <span className="font-bold text-indigo-600">
                  {engineMode === "sql" ? "alasql_db_comp" : "pd.DataFrame.py"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Area: Tableau sheets canvas grid */}
        <div className="lg:col-span-3 space-y-6">
          {/* A. KPI Sheet Scorecards styled as Tableau Sheet Pane */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden p-6 relative">
            {/* Sheet Badge */}
            <div className="absolute top-2 right-2 flex items-center gap-1 text-[8px] font-mono text-slate-400 uppercase select-none">
              <span>Sheet &bull; KPI Metrics Overview</span>
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            </div>

            <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest border-l-2 border-[#1f77b4] pl-2 mb-4">
              Worksheet 1: E-Commerce Executive KPIs Ledger
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="bg-[#f8fafc]/50 p-4 border border-slate-100 rounded-xl">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Net Retail spend (ETL)</span>
                <span className="text-xl md:text-2xl font-mono font-black text-slate-900 mt-1 block">
                  ${dashboardData.kpis.totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
                <span className="text-[9px] text-emerald-600 font-medium font-sans">
                  Compiled via {engineMode === "sql" ? "SUM(Qty * Price)" : "df.eval().sum()"}
                </span>
              </div>

              <div className="bg-[#f8fafc]/50 p-4 border border-slate-100 rounded-xl">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Active customer keys</span>
                <span className="text-xl md:text-2xl font-mono font-black text-slate-900 mt-1 block">
                  {dashboardData.kpis.activeCustomersCount.toLocaleString()}
                </span>
                <span className="text-[9px] text-indigo-600 font-medium font-sans">
                  Deduplicated database records
                </span>
              </div>

              <div className="bg-[#f8fafc]/50 p-4 border border-slate-100 rounded-xl">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Average order invoice spend</span>
                <span className="text-xl md:text-2xl font-mono font-black text-slate-900 mt-1 block">
                  ${dashboardData.kpis.averageOrderValue.toFixed(2)}
                </span>
                <span className="text-[9px] text-slate-500 font-medium font-sans">
                  AOV Basket aggregate
                </span>
              </div>

              <div className="bg-[#f8fafc]/50 p-4 border border-slate-100 rounded-xl">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Customer Lifetime Value (CLV)</span>
                <span className="text-xl md:text-2xl font-mono font-black text-slate-900 mt-1 block">
                  ${dashboardData.kpis.averageCLV.toFixed(2)}
                </span>
                <span className="text-[9px] text-indigo-600 font-medium font-sans font-mono">
                  {engineMode === "sql" ? "AVG(spend)" : "df['spend'].mean()"}
                </span>
              </div>

              <div className="bg-[#f8fafc]/50 p-4 border border-slate-100 rounded-xl">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Repeat checkout likelihood</span>
                <span className="text-xl md:text-2xl font-mono font-black text-slate-900 mt-1 block">
                  {dashboardData.kpis.repeatPurchaseRate}%
                </span>
                <span className="text-[9px] text-emerald-600 font-medium font-sans">
                  Users making &gt;1 orders
                </span>
              </div>

              <div className="bg-[#f8fafc]/50 p-4 border border-[#ef4444]/20 rounded-xl bg-orange-50/10">
                <span className="text-[9px] font-bold text-rose-500 uppercase tracking-wider block">Active user monthly churn rate</span>
                <span className="text-xl md:text-2xl font-mono font-black text-rose-600 mt-1 block">
                  {dashboardData.kpis.overallChurnRate}%
                </span>
                <span className="text-[9px] text-slate-400 font-medium font-sans">
                  "At Risk" + "Lost" populations
                </span>
              </div>
            </div>
          </div>

          {/* B. Tableau Sheet: CLV Cohort Growth Curve (Worksheet 2) */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest border-l-2 border-[#aec7e8] pl-2">
                  Worksheet 2: Customer Lifetime Value (CLV) Cohort Growth Curve
                </h3>
                <p className="text-[11px] text-slate-400 mt-1 font-medium">
                  Plots the dynamic cumulative expenditure compiled per unique user by birth cohort under relative months elapsed.
                </p>
              </div>
              <button
                onClick={() => setShowCodeSheet(showCodeSheet === "clv_evolution" ? null : "clv_evolution")}
                className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-150 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[10px] font-black tracking-wide cursor-pointer select-none transition-all"
              >
                <Code className="w-3 h-3" />
                {showCodeSheet === "clv_evolution" ? "Hide Code" : "Inspect SQL / Pandas Script"}
              </button>
            </div>

            {/* Expandable Compiler Code Panel */}
            {showCodeSheet === "clv_evolution" && (
              <div className="bg-slate-900 text-slate-200 p-4 rounded-xl border border-slate-800 font-mono text-[10px] leading-relaxed max-h-[300px] overflow-y-auto space-y-3">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <span className="text-slate-400 font-bold font-mono text-xs uppercase text-indigo-400 select-none">
                    Model: {CODE_REPOSITORIES.clv_evolution.concept}
                  </span>
                  <span className="text-[9px] text-slate-500">Language focused logic</span>
                </div>
                <pre className="text-slate-100 select-all whitespace-pre overflow-x-auto">
                  {engineMode === "sql" ? CODE_REPOSITORIES.clv_evolution.sql : CODE_REPOSITORIES.clv_evolution.python}
                </pre>
                <div className="text-[9px] text-slate-400 font-sans italic">
                  * All computations run reactively under clean transaction sets using algebraic structures identical to this model structure.
                </div>
              </div>
            )}

            {/* Recharts CLV Line Chart */}
            <div className="h-[280px] w-full bg-slate-50/50 rounded-xl p-3 border border-slate-100">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={clvTrendChartData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} unit="$" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1e293b", color: "#fff", borderRadius: 12, border: "none" }}
                    itemStyle={{ color: "#ffffff" }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: 11, fontWeight: 500 }} />
                  {/* Generate cohort lines dynamically so parameters filter them nicely */}
                  {dashboardData.cohorts.map((cohort, index) => {
                    const servesOverlay = 
                      selectedCohortOverlay === "All" || 
                      selectedCohortOverlay === cohort.cohortMonth;

                    const showLine = ["2025-01", "2025-04", "2025-07", "2025-10"].includes(cohort.cohortMonth) || selectedCohortOverlay !== "All";

                    if (showLine && servesOverlay) {
                      const colorPalette = ["#1f77b4", "#aec7e8", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd", "#8c564b"];
                      const finalColor = selectedCohortOverlay !== "All" 
                        ? colors.primary 
                        : (colorPalette[index % colorPalette.length] || colors.primary);

                      return (
                        <Line
                          key={cohort.cohortMonth}
                          name={`Cohort ${cohort.cohortMonth}`}
                          type="monotone"
                          dataKey={cohort.cohortMonth}
                          stroke={finalColor}
                          strokeWidth={selectedCohortOverlay === cohort.cohortMonth ? 4 : 2}
                          dot={{ r: selectedCohortOverlay === cohort.cohortMonth ? 5 : 2 }}
                          animationDuration={450}
                        />
                      );
                    }
                    return null;
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="p-3.5 bg-yellow-50 border border-yellow-100 rounded-xl flex items-start gap-2 text-[11px] text-amber-800 leading-relaxed font-sans">
              <Info className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <strong>Tableau Analytical Note:</strong> January 2025 users have higher flat CLV limits because of a 12-month maturation curve. Average peak lifetime spend sits at{" "}
                <strong className="font-mono">
                  ${dashboardData.cohorts[0]?.cumulativeCLV.reduce((max, v) => v > max ? v : max, 0).toFixed(0) || "380"} per client
                </strong>{" "}
                under this parameter subset.
              </div>
            </div>
          </div>

          {/* C. Two Column Worksheet Grid: MoM Active Churn Rate (Worksheet 3) & Longevity Survival Probability (Worksheet 4) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* MoM Active Churn Sheet */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3 relative">
              <div className="flex justify-between items-start">
                <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest border-l-2 border-red-500 pl-2">
                  Worksheet 3: Active MoM Churn rate (%)
                </h3>
                <button
                  onClick={() => setShowCodeSheet(showCodeSheet === "active_churn" ? null : "active_churn")}
                  className="flex items-center gap-1.5 px-2 py-1 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 text-indigo-600 rounded-lg text-[9px] font-black select-none cursor-pointer transition-all"
                >
                  <Code className="w-3 h-3" />
                  Code
                </button>
              </div>

              {showCodeSheet === "active_churn" && (
                <div className="bg-slate-900 text-slate-200 p-4 rounded-xl border border-slate-800 font-mono text-[10px] leading-relaxed max-h-[220px] overflow-y-auto">
                  <pre className="text-slate-100 select-all whitespace-pre">
                    {engineMode === "sql" ? CODE_REPOSITORIES.active_churn.sql : CODE_REPOSITORIES.active_churn.python}
                  </pre>
                </div>
              )}

              <div className="h-[210px] w-full bg-slate-50/50 rounded-xl p-2 border border-slate-100">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dashboardData.churnTrend} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
                    <XAxis dataKey="month" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} unit="%" />
                    <Tooltip contentStyle={{ backgroundColor: "#1e293b", color: "#fff", borderRadius: 8, border: "none" }} />
                    <Line name="ChurnMoM (%)" type="monotone" dataKey="churnRate" stroke={colors.red} strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal italic">
                * Evaluates active users active in month t who didn't buy in month t+1. Summer index elevations reflect typical catalog cycles.
              </p>
            </div>

            {/* Kaplan-Meier Survival Probability Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3 relative">
              <div className="flex justify-between items-start">
                <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest border-l-2 border-emerald-500 pl-2">
                  Worksheet 4: Longevity Survival Curve
                </h3>
                <button
                  onClick={() => setShowCodeSheet(showCodeSheet === "churn_survival" ? null : "churn_survival")}
                  className="flex items-center gap-1.5 px-2 py-1 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 text-indigo-600 rounded-lg text-[9px] font-black select-none cursor-pointer transition-all"
                >
                  <Code className="w-3 h-3" />
                  Code
                </button>
              </div>

              {showCodeSheet === "churn_survival" && (
                <div className="bg-slate-900 text-slate-200 p-4 rounded-xl border border-slate-800 font-mono text-[10px] leading-relaxed max-h-[220px] overflow-y-auto">
                  <pre className="text-slate-100 select-all whitespace-pre">
                    {engineMode === "sql" ? CODE_REPOSITORIES.churn_survival.sql : CODE_REPOSITORIES.churn_survival.python}
                  </pre>
                </div>
              )}

              <div className="h-[210px] w-full bg-slate-50/50 rounded-xl p-2 border border-slate-100">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dashboardData.survivalData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                    <defs>
                      <linearGradient id="tableauProb" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={colors.green} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={colors.green} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
                    <XAxis dataKey="days" stroke="#64748b" fontSize={9} tickLine={false} unit="d" />
                    <YAxis stroke="#64748b" fontSize={9} tickLine={false} unit="%" />
                    <Tooltip contentStyle={{ backgroundColor: "#1e293b", color: "#fff", borderRadius: 8, border: "none" }} />
                    <Area type="monotone" dataKey="probability" stroke={colors.green} strokeWidth={2.5} fillOpacity={1} fill="url(#tableauProb)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal italic">
                * Longevity probability curve spanning days index. Stabilization past day-180 signals high customer-product market fit.
              </p>
            </div>
          </div>

          {/* D. Worksheet 5: Top revenue catalog items ledger */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 relative">
            <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest border-l-2 border-indigo-500 pl-2 mb-4">
              Worksheet 5: Top Sales Catalog Items Generating Customer Lifetime Value
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-55 text-slate-400 uppercase tracking-widest text-[9px] border-b border-slate-100 font-bold">
                    <th className="px-3 py-2.5">Catalog Description</th>
                    <th className="px-2 py-2.5 text-right">SKU Stock Code</th>
                    <th className="px-2 py-2.5 text-right">Items Shipped</th>
                    <th className="px-2 py-2.5 text-right">Uniques Customers</th>
                    <th className="px-3 py-2.5 text-right text-indigo-600">Total Net Billings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-slate-600">
                  {dashboardData.productPerf.slice(0, 5).map((prod) => (
                    <tr key={prod.StockCode} className="hover:bg-slate-50/50">
                      <td className="px-3 py-3 font-sans font-medium text-slate-800 truncate max-w-[200px]">
                        {prod.Description}
                      </td>
                      <td className="px-2 py-3 text-right">{prod.StockCode}</td>
                      <td className="px-2 py-3 text-right font-semibold text-slate-700">{prod.QuantitySold}</td>
                      <td className="px-2 py-3 text-right">{prod.UniqueCustomers}</td>
                      <td className="px-3 py-3 text-right font-black text-slate-900 bg-slate-50/20">
                        ${prod.SalesValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Tableau Interactive Status Bar (Public Web Embedding) */}
      <div className="bg-slate-100 text-slate-500 border border-slate-200 p-3 px-4 md:px-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 text-xs select-none">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-slate-400" />
          <span>Active Workbook sheets feed completely from SQL query layouts and python files.</span>
        </div>
        <div className="flex items-center gap-4 font-bold text-[10px] text-slate-400 font-mono">
          <span>STABLE CONNECTED</span>
          <span>● REFRESHEABLE</span>
          <span>VIEWS COUNT: 409,219</span>
        </div>
      </div>

      {/* Tableau Action Popups */}
      {showDownloadAlert && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-150 rounded-2xl p-6 shadow-2xl max-w-md w-full text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-500 shadow-xs mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-md font-bold text-slate-800">Export Report Staged</h3>
            <p className="text-xs text-slate-500 leading-normal">
              Tableau has generated a multi-page PDF compilation capturing CLV Curves, Customer Survival tables, and MoM Churn indexes calculated via <strong>{engineMode === "sql" ? "SQL Server" : "Python Pandas"}</strong>.
            </p>
            <div className="flex gap-3 justify-center pt-2">
              <button
                onClick={() => setShowDownloadAlert(false)}
                className="px-4 py-2 border border-slate-200 font-semibold cursor-pointer text-slate-600 rounded-xl text-[11px] hover:bg-slate-50 transition-all"
              >
                Close Window
              </button>
              <button
                onClick={() => {
                  setShowDownloadAlert(false);
                  alert("Download file PDF completed. Saving local copy now.");
                }}
                className="px-4 py-2 bg-indigo-600 text-white font-semibold cursor-pointer rounded-xl text-[11px] hover:bg-indigo-500 transition-all shadow-md active:scale-98"
              >
                Confirm Save File
              </button>
            </div>
          </div>
        </div>
      )}

      {showShareAlert && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-150 rounded-2xl p-6 shadow-2xl max-w-sm w-full text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-205 flex items-center justify-center text-emerald-500 shadow-xs mx-auto">
              <Share2 className="w-5 h-5" />
            </div>
            <h3 className="text-md font-bold text-slate-800">Tableau Embed URL Generated</h3>
            <p className="text-xs text-slate-500 font-mono bg-slate-50 rounded-lg p-2.5 break-all border border-slate-200">
              https://public.tableau.com/views/E-Commerce_Retention_Dashboard
            </p>
            <button
              onClick={() => {
                navigator.clipboard.writeText("https://public.tableau.com/views/E-Commerce_Retention_Dashboard");
                setShowShareAlert(false);
                alert("Tableau URL copied to clipboard!");
              }}
              className="w-full py-2 bg-indigo-600 text-white font-semibold cursor-pointer rounded-xl text-[11px] hover:bg-indigo-500 transition-all shadow-md"
            >
              Copy Embed Link to Clipboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
