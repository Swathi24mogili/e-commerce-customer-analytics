/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Grid, Eye, Percent, Users, DollarSign, Calendar, TrendingUp, AlertTriangle, Lightbulb, Code, Database } from "lucide-react";
import { CohortData } from "../types";

interface CohortAnalysisProps {
  cohorts: CohortData[];
}

export default function CohortAnalysis({ cohorts }: CohortAnalysisProps) {
  const [metricTab, setMetricTab] = useState<"percentage" | "count" | "clv">("percentage");
  const [selectedCohortMonth, setSelectedCohortMonth] = useState<string>("2025-01");
  const [hoverCell, setHoverCell] = useState<{ row: string; offset: number } | null>(null);
  
  // Tableau Practice and Code parameters
  const [showCode, setShowCode] = useState<boolean>(false);
  const [codeEngine, setCodeEngine] = useState<"sql" | "python">("python");

  // Quick interpolation to create a stunning, custom-colored BI heatmap
  const getCellStyles = (value: number, offset: number, isStartingMonth: boolean) => {
    if (isStartingMonth) {
      return { bg: "#312e81", text: "#ffffff" }; // Cohort Month 0 deep index color
    }
    if (value === 0) {
      return { bg: "#f8fafc", text: "#cbd5e1" }; // No data or expired offset
    }

    let ratio = Math.min(100, value) / 100;
    if (metricTab === "clv") {
      // CLV grows over months, let's normalize by max of that cohort to show scaling progression
      ratio = Math.min(1, value / 450); // Bound around $450 to spread color depth
    }

    // Blend rgb styles dynamically from soft light purple (#eef2ff) to intense indigo (#4338ca)
    const r = Math.round(238 - (238 - 67) * ratio);
    const g = Math.round(242 - (242 - 56) * ratio);
    const b = Math.round(255 - (255 - 202) * ratio);

    return {
      bg: `rgb(${r}, ${g}, ${b})`,
      text: ratio > 0.45 ? "#ffffff" : "#1e293b"
    };
  };

  const selectedCohort = cohorts.find(c => c.cohortMonth === selectedCohortMonth) || cohorts[0];

  // Helper to describe relative month titles
  const getMonths = () => {
    return Array.from({ length: 12 }, (_, i) => `Month ${i}`);
  };

  // Analyze cohort specific trends programmatically to generate intelligent AI-style analyst notes!
  const getCohortInsights = (cohName: string, size: number, m1Rate: number, m6Rate: number, totalClv: number): { highlight: string; tips: string } => {
    if (size === 0) return { highlight: "Cohort empty.", tips: "Please search and run database executions." };
    
    const notesMap: { [key: string]: { highlight: string; tips: string } } = {
      "2025-01": {
        highlight: "Our oldest high-volume customer seed. High retention across all phases.",
        tips: "These are early loyalists who established your core product fit. Send exclusive anniversary VIP gifts in December."
      },
      "2025-02": {
        highlight: "Moderate initial value but exhibits an exceptional Month-1 resurrection surge.",
        tips: "Likely responsive to Valentine's seasonal re-targeting. Repeat campaigns next year."
      },
      "2025-05": {
        highlight: "High-value cohort with a high proportion of high-intent whale buyers.",
        tips: "These customers represent maximum monetary weight. Set up early-access beta invitations for new designs."
      },
      "2025-06": {
        highlight: "Exhibits immediate early early churn drop-offs with low Month-2 survival.",
        tips: "Indicates issues with early onboarding. Trigger a 48-hour follow up survey to capture frictions."
      },
      "2025-11": {
        highlight: "Excellent Month-1 retention rate (85%) because of early Christmas winter campaigns.",
        tips: "Highly transactional winter cohort. Convert them with post-holiday coupons to maintain momentum."
      }
    };

    // Fallback notes programmatically configured
    const defaultNotes = {
      highlight: `Standard cohort with ${size} accounts. Month-1 retention is at ${m1Rate}%. Cumulative growth value sits at $${totalClv}/user.`,
      tips: m1Rate < 40 
        ? "Onboarding rates are tracking slightly below normal bounds (<40%). Trigger instant re-engagement welcome emails."
        : "Standard tracking. Focus on upselling additional complementary catalogue line items."
    };

    return notesMap[cohName] || defaultNotes;
  };

  const insights = getCohortInsights(
    selectedCohort.cohortMonth,
    selectedCohort.size,
    selectedCohort.retentionRates[1] || 0,
    selectedCohort.retentionRates[6] || 0,
    selectedCohort.cumulativeCLV[selectedCohort.cumulativeCLV.length - 1] || 0
  );

  return (
    <div className="space-y-6">
      {/* Title & Toggle Metric Headers */}
      <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
            <Grid className="w-5 h-5 text-indigo-500" />
            Class-leading Cohort Retention & Spending Ledger Heatmap
          </h2>
          <p className="text-slate-500 text-sm max-w-4xl mt-1">
            Tracking customer longevity over time. We group customers by their joining month (birth cohort) and analyze how many individual accounts (or percentages) returned to purchase in consecutive months.
          </p>
        </div>

        {/* Heatmap Metric Selector tabs */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/50 shrink-0">
          <button
            onClick={() => setMetricTab("percentage")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              metricTab === "percentage"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600 hover:text-indigo-600"
            }`}
          >
            <Percent className="w-3.5 h-3.5" />
            Retention %
          </button>
          <button
            onClick={() => setMetricTab("count")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              metricTab === "count"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600 hover:text-indigo-600"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Active Users
          </button>
          <button
            onClick={() => setMetricTab("clv")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              metricTab === "clv"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600 hover:text-indigo-600"
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            Cumulative Spend
          </button>
        </div>
      </div>

      {/* Code Inspection Sheet button */}
      <div className="flex flex-col sm:flex-row justify-between items-center bg-slate-100 border border-slate-250/60 rounded-2xl p-4 gap-4 shadow-sm">
        <div className="text-xs text-slate-500 font-medium">
          💡 The heatmap grid under Worksheet 2 is generated via clean SQL CTE aggregates or Pandas DataFrame pivot logic.
        </div>
        <button
          onClick={() => setShowCode(!showCode)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer whitespace-nowrap"
        >
          <Code className="w-3.5 h-3.5" />
          {showCode ? "Hide Code Sheet" : "Inspect SQL & Python Logic"}
        </button>
      </div>

      {showCode && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4 text-slate-200">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <h3 className="text-xs font-bold font-mono text-slate-450 uppercase tracking-widest flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-400" />
              Cohort Matrix Code Formulation Sheet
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

          <pre className="font-mono text-[10px] md:text-xs text-slate-100 select-all whitespace-pre overflow-x-auto max-h-[280px] leading-relaxed">
            {codeEngine === "sql" ? `WITH CustomerJoinMonth AS (
  -- Step 1: Find joining (birth) date of each customer Account
  SELECT CustomerID, MIN(InvoiceDate) AS EarliestPurchaseDate,
         DATE_TRUNC('month', MIN(InvoiceDate)) AS CohortMonthYear
  FROM raw_online_retail
  WHERE CustomerID IS NOT NULL
  GROUP BY CustomerID
),
RelativeOffsets AS (
  -- Step 2: Compute monthly grid offsets of purchases relative to join month
  SELECT r.CustomerID, c.CohortMonthYear,
         ((DATE_PART('year', r.InvoiceDate) - DATE_PART('year', c.EarliestPurchaseDate)) * 12 +
          (DATE_PART('month', r.InvoiceDate) - DATE_PART('month', c.EarliestPurchaseDate))) AS MonthOffset
  FROM raw_online_retail r
  JOIN CustomerJoinMonth c ON r.CustomerID = c.CustomerID
  WHERE r.Quantity > 0 AND r.UnitPrice > 0
),
CohortSizes AS (
  -- Step 3: Tally initial total size per cohort
  SELECT CohortMonthYear, COUNT(DISTINCT CustomerID) as CohortInitialSize
  FROM CustomerJoinMonth
  GROUP BY CohortMonthYear
),
ActiveCountPerOffset AS (
  -- Step 4: Count of unique active returning users per relative offset month
  SELECT CohortMonthYear, MonthOffset, COUNT(DISTINCT CustomerID) AS ActiveReturningUsers
  FROM RelativeOffsets
  WHERE MonthOffset BETWEEN 0 AND 11
  GROUP BY CohortMonthYear, MonthOffset
)
SELECT 
  a.CohortMonthYear,
  s.CohortInitialSize,
  a.MonthOffset,
  a.ActiveReturningUsers,
  -- Step 5: Express active returning as a percentage rate (%)
  ROUND((a.ActiveReturningUsers::NUMERIC / s.CohortInitialSize) * 100, 1) AS RetentionRatePercent
FROM ActiveCountPerOffset a
JOIN CohortSizes s ON a.CohortMonthYear = s.CohortMonthYear
ORDER BY a.CohortMonthYear, a.MonthOffset;` : `# Python script using Pandas to generate client cohort retention matrix
import pandas as pd
import numpy as np

def generate_cohort_matrix(df):
    df['InvoiceDate'] = pd.to_datetime(df['InvoiceDate'])
    
    # 1. Determine cohort grouping based on customer's first-ever invoice month
    first_purchase = df.groupby('CustomerID')['InvoiceDate'].transform('min')
    df['CohortMonth'] = first_purchase.dt.to_period('M')
    df['InvoicePeriod'] = df['InvoiceDate'].dt.to_period('M')
    
    # 2. Group by cohort month and purchase period to calculate relative months
    df_group = df.groupby(['CohortMonth', 'InvoicePeriod']).agg(n_customers=('CustomerID', 'nunique')).reset_index()
    
    # Calculate relative month offset elapsed
    df_group['PeriodOffset'] = (df_group['InvoicePeriod'] - df_group['CohortMonth']).apply(lambda x: x.n)
    
    # 3. Pivot tables into visual rows and columns
    cohort_pivot = df_group.pivot_table(index='CohortMonth', columns='PeriodOffset', values='n_customers')
    
    # 4. Divide by Cohort Month 0 size to convert into percentages (%)
    cohort_sizes = cohort_pivot.iloc[:, 0]
    retention_rates = cohort_pivot.divide(cohort_sizes, axis=0) * 100
    
    return retention_rates`}
          </pre>
        </div>
      )}

      {/* Cohort Matrix Scroll Area */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="px-5 py-3.5 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Cohort Birth Month</th>
                <th className="px-5 py-3.5 text-center text-[11px] font-semibold text-slate-400 uppercase tracking-widest bg-slate-50/50 border-r border-slate-100">Clients</th>
                {getMonths().map((m, mIdx) => (
                  <th key={mIdx} className="px-2 py-3 text-[10px] font-mono font-medium text-slate-400 text-center uppercase min-w-[72px]">
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cohorts.map((row) => {
                const totalInCohort = row.size;
                const isSelected = selectedCohortMonth === row.cohortMonth;

                // Month offset boundary check (Cannot see Month 8 for a cohort born in Sept 2025 since data stops Dec 20)
                const [_, mStr] = row.cohortMonth.split("-");
                const cohortStartM = parseInt(mStr, 10) - 1;

                return (
                  <tr
                    key={row.cohortMonth}
                    onClick={() => setSelectedCohortMonth(row.cohortMonth)}
                    className={`cursor-pointer transition-colors relative border-b border-slate-100/50 ${
                      isSelected ? "bg-indigo-50/20" : "hover:bg-slate-50/40"
                    }`}
                  >
                    {/* cohort label */}
                    <td className="px-5 py-3 text-left font-semibold text-xs text-slate-700 whitespace-nowrap flex items-center gap-2">
                      <Calendar className="w-4.5 h-4.5 text-slate-300" />
                      {row.cohortMonth}
                    </td>

                    {/* initial size standard label */}
                    <td className="px-5 py-3 bg-slate-50/30 text-center font-mono font-bold text-xs text-slate-600 border-r border-slate-100">
                      {totalInCohort}
                    </td>

                    {/* cohort columns */}
                    {row.retentionRates.map((rate, offset) => {
                      const activeCount = row.retention[offset];
                      const clvValue = row.cumulativeCLV[offset];
                      const isStartingMonth = offset === 0;

                      // Check calendar horizon
                      const isFutureCell = offset > (11 - cohortStartM);
                      
                      let cellVal = 0;
                      let displayStr = "-";

                      if (!isFutureCell) {
                        if (metricTab === "percentage") {
                          cellVal = rate;
                          displayStr = `${rate.toFixed(0)}%`;
                        } else if (metricTab === "count") {
                          cellVal = (activeCount / totalInCohort) * 100; // use retention percent for heatmap bg scaling
                          displayStr = `${activeCount}`;
                        } else {
                          cellVal = clvValue; // use clv value
                          displayStr = `$${clvValue.toFixed(0)}`;
                        }
                      }

                      const styles = getCellStyles(cellVal, offset, isStartingMonth && metricTab !== "clv");
                      const isCellHovered = hoverCell?.row === row.cohortMonth && hoverCell?.offset === offset;

                      return (
                        <td
                          key={offset}
                          onMouseEnter={() => !isFutureCell && setHoverCell({ row: row.cohortMonth, offset })}
                          onMouseLeave={() => setHoverCell(null)}
                          style={{
                            backgroundColor: isFutureCell ? "#ffffff" : styles.bg,
                            color: isFutureCell ? "#cbd5e1" : styles.text,
                            opacity: isFutureCell ? 0.35 : 1
                          }}
                          className={`p-2 py-3 text-[11px] font-mono font-medium border border-white transition-all transition-duration-200 relative ${
                            isCellHovered ? "ring-2 ring-indigo-600 scale-[1.08] z-10 shadow-md font-semibold" : ""
                          }`}
                        >
                          {!isFutureCell && displayStr}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cohort Deep-Dive Summary Panel */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Retention Statistics cards */}
        <div className="md:col-span-4 bg-white border border-slate-100 shadow-sm rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-indigo-500" />
              Cohort {selectedCohort.cohortMonth} Stats
            </h3>
            <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md font-mono font-bold">
              {selectedCohort.size} initial users
            </span>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-xl">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Month-1 Velocity (Retention)</span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl font-mono font-extrabold text-indigo-950">
                  {selectedCohort.retentionRates[1] ? `${selectedCohort.retentionRates[1]}%` : "N/A"}
                </span>
                <span className="text-xs text-slate-500">
                  ({selectedCohort.retention[1]} active of {selectedCohort.size})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 border border-slate-100 rounded-xl">
                <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Month-0 Revenue</span>
                <div className="font-mono text-md font-bold text-slate-700 mt-0.5">
                  ${selectedCohort.revenue[0].toLocaleString(undefined, { minimumFractionDigits: 0 })}
                </div>
              </div>
              <div className="p-3 border border-slate-100 rounded-xl">
                <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Total Cohort Spend</span>
                <div className="font-mono text-md font-bold text-slate-700 mt-0.5">
                  ${selectedCohort.revenue.reduce((a, b) => a + b, 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
              </div>
            </div>

            <div className="p-4 bg-indigo-950 text-white rounded-xl">
              <span className="text-[10px] uppercase font-semibold text-indigo-200 tracking-wider">Current Customer Lifetime Value (CLV)</span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-2xl font-mono font-extrabold text-indigo-300">
                  ${selectedCohort.cumulativeCLV[selectedCohort.cumulativeCLV.length - 1 - (12 - selectedCohort.size === 0 ? 0 : 0)] ? selectedCohort.cumulativeCLV.reduce((max, v) => v > max ? v : max, 0).toFixed(2) : "0.00"}
                </span>
                <span className="text-[10px] text-indigo-200">/ user peak</span>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic AI Insights panel */}
        <div className="md:col-span-8 bg-white border border-slate-100 shadow-sm rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-1.5 mb-4">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              Cohort Deep-Dive Analytical Insights
            </h3>

            <div className="space-y-4">
              <div className="flex gap-3 items-start p-4 bg-amber-50/50 border border-amber-100 rounded-xl">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-amber-900 mb-0.5">Performance Diagnostics</h4>
                  <p className="text-xs text-amber-800/90 leading-relaxed font-medium">
                    {insights.highlight}
                  </p>
                </div>
              </div>

              <div className="flex gap-3 items-start p-4 bg-indigo-50/30 border border-indigo-100/50 rounded-xl">
                <Lightbulb className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-indigo-950 mb-0.5">Marketing & Operational Recommendation</h4>
                  <p className="text-xs text-indigo-900/90 leading-relaxed font-medium">
                    {insights.tips}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 font-sans border-t border-slate-100 pt-3 mt-4">
            * Cohort Months represent cohorts created in 2025. Data is analyzed up to the calendar cutoff (reference boundary Dec 20, 2025). Month ranges running past this date show as empty cells representing future predictions.
          </div>
        </div>
      </div>
    </div>
  );
}
