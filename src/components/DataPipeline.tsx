/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Play, Database, Flame, CheckCircle, Terminal, FileText, ChevronRight, AlertCircle, RefreshCw } from "lucide-react";
import { Transaction } from "../types";

interface DataPipelineProps {
  rawTransactions: Transaction[];
  cleanTransactions: any[];
  pipelineLog: string[];
  stats: {
    rawRows: number;
    duplicateRows: number;
    nullCustomerRows: number;
    cancellationRows: number;
    finalCleanRows: number;
  };
  onExecute: () => void;
  isExecuting: boolean;
}

export default function DataPipeline({
  rawTransactions,
  cleanTransactions,
  pipelineLog,
  stats,
  onExecute,
  isExecuting
}: DataPipelineProps) {
  const [activeCodeTab, setActiveCodeTab] = useState<"sql" | "python">("python");
  const [visibleLogs, setVisibleLogs] = useState<string[]>([]);
  const [runProgress, setRunProgress] = useState(0);

  // Animate the streaming of pipeline logs during execution simulating a server
  useEffect(() => {
    if (isExecuting) {
      setVisibleLogs([]);
      setRunProgress(0);
      let currentLogIndex = 0;
      
      const logInterval = setInterval(() => {
        if (currentLogIndex < pipelineLog.length) {
          setVisibleLogs((prev) => [...prev, pipelineLog[currentLogIndex]]);
          setRunProgress((prev) => Math.min(100, Math.floor(((currentLogIndex + 1) / pipelineLog.length) * 100)));
          currentLogIndex++;
        } else {
          clearInterval(logInterval);
        }
      }, 500);

      return () => clearInterval(logInterval);
    } else {
      setVisibleLogs(pipelineLog);
      setRunProgress(100);
    }
  }, [isExecuting, pipelineLog]);

  const sqlCode = `-- ETL Sanitization Pipeline for E-Commerce Data
-- 1. Remove exact duplicate transactions
WITH UniqueTransactions AS (
  SELECT DISTINCT 
    InvoiceNo, StockCode, Description, 
    Quantity, InvoiceDate, UnitPrice, 
    CustomerID, Country
  FROM raw_online_retail
),

-- 2. Drop records where CustomerID is missing (anonymous guests)
FilteredCustomers AS (
  SELECT *
  FROM UniqueTransactions
  WHERE CustomerID IS NOT NULL 
    AND TRIM(CustomerID) != ''
),

-- 3. Prune returned orders / cancellations
-- (Negative quantity represent cancellations, saved for refund adjustments in RFM calculations)
CleanTransactions AS (
  SELECT *
  FROM FilteredCustomers
  WHERE Quantity > 0 
    AND UnitPrice > 0
)

SELECT * FROM CleanTransactions;`;

  const pythonCode = `import pandas as pd
import datetime as dt

def clean_retail_data(file_path):
    # Load raw transactional database logs
    df = pd.read_csv(file_path)
    
    # 1. Deduplicate identical log strings
    initial_rows = len(df)
    df.drop_duplicates(inplace=True)
    duplicates_filtered = initial_rows - len(df)
    
    # 2. Impute/Drop missing user identifiers
    # We drop null CustomerID rows as they cannot be mapped to cohorts/RFM tags
    df = df.dropna(subset=['CustomerID'])
    df['CustomerID'] = df['CustomerID'].astype(str)
    
    # 3. Clean transaction returns (Quantity < 0)
    # We split cancellations into a separate dataframe for return ledger adjustments
    df_clean = df[(df['Quantity'] > 0) & (df['UnitPrice'] > 0)].copy()
    df_cancelled = df[df['InvoiceNo'].str.startswith('C', na=False) | (df['Quantity'] < 0)].copy()
    
    print(f"Duplicates removed: {duplicates_filtered}")
    print(f"Final clean business records: {len(df_clean)}")
    
    return df_clean, df_cancelled`;

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2 mb-2">
          <Database className="w-5 h-5 text-indigo-500" />
          E-Commerce Transaction Data & Cleaning Pipeline
        </h2>
        <p className="text-slate-500 text-sm max-w-4xl">
          Retail ledger logs are notoriously messy, containing exact duplicate items due to slow servers,
          missing client customer keys, and reversed/cancelled items. For statistically accurate Cohort Retention and RFM Customer Lifetime Value calculations, we must execute a precise ETL (Extract, Transform, Load) sanitization script in either 
          <strong className="text-indigo-600 font-medium"> SQL</strong> or <strong className="text-indigo-600 font-medium">Python (Pandas)</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Editor & Control Panel */}
        <div className="lg:col-span-7 flex flex-col space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col flex-grow">
            {/* Header Tabs */}
            <div className="bg-slate-950 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-rose-500" />
                  <div className="w-3 h-3 rounded-full bg-amber-500" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                </div>
                <div className="h-4 w-[1px] bg-slate-800 mx-1" />
                <span className="text-xs text-slate-400 font-mono flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                  etl_pipeline_query.py
                </span>
              </div>
              <div className="flex bg-slate-900 rounded-lg p-0.5 border border-slate-800">
                <button
                  onClick={() => setActiveCodeTab("python")}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    activeCodeTab === "python"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Pandas
                </button>
                <button
                  onClick={() => setActiveCodeTab("sql")}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    activeCodeTab === "sql"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  SQL
                </button>
              </div>
            </div>

            {/* Code display block */}
            <div className="p-5 font-mono text-[11px] md:text-xs overflow-x-auto text-slate-300 leading-relaxed bg-[#0b0f19] flex-grow select-all">
              <pre className="whitespace-pre">
                {activeCodeTab === "sql" ? sqlCode : pythonCode}
              </pre>
            </div>

            {/* ETL Executor Button */}
            <div className="bg-slate-950 border-t border-slate-800 p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="text-xs text-slate-400">
                {stats.finalCleanRows > 0 && !isExecuting ? (
                  <span className="flex items-center gap-1 text-emerald-400 font-medium">
                    <CheckCircle className="w-4 h-4" />
                    Clean dataset loaded & indexed (100% stable)
                  </span>
                ) : (
                  <span>Compile and run script to clean transactional data</span>
                )}
              </div>
              <button
                onClick={onExecute}
                disabled={isExecuting}
                className={`w-full md:w-auto px-5 py-2.5 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all ${
                  isExecuting
                    ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                    : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/20 active:scale-98"
                }`}
              >
                {isExecuting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-slate-300" />
                    Executing Pipeline...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white text-white" />
                    Execute ETL Pipeline
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic Terminal Logs & Stats */}
        <div className="lg:col-span-5 flex flex-col space-y-6">
          {/* Logs Terminal */}
          <div className="bg-slate-950 border border-slate-900 shadow-xl rounded-2xl overflow-hidden flex flex-col h-[280px]">
            <div className="bg-slate-900/60 px-4 py-2 border-b border-slate-900 flex justify-between items-center">
              <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase font-semibold">
                Live Server Pipeline Execution Terminal
              </span>
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            
            <div className="p-4 overflow-y-auto flex-grow font-mono text-[10px] space-y-2 text-slate-300 scrollbar-thin scrollbar-thumb-slate-800">
              {visibleLogs.length === 0 ? (
                <div className="text-slate-600 italic h-full flex items-center justify-center text-xs">
                  Awaiting database run instruction...
                </div>
              ) : (
                visibleLogs.map((log, lIdx) => (
                  <div
                    key={lIdx}
                    className={`${
                      log.includes("Success") || log.includes("Final active")
                        ? "text-emerald-400 font-medium"
                        : log.includes("Step")
                        ? "text-indigo-400 font-medium"
                        : log.includes("Filtered out") || log.includes("Pruned") || log.includes("Isolated")
                        ? "text-amber-400"
                        : "text-slate-400"
                    }`}
                  >
                    <span className="text-slate-600 mr-1.5">&gt;</span>
                    {log}
                  </div>
                ))
              )}
            </div>

            {isExecuting && (
              <div className="px-4 py-2 bg-slate-900/40 border-t border-slate-900">
                <div className="w-full bg-slate-800 rounded-full h-1">
                  <div
                    className="bg-indigo-500 h-1 rounded-full transition-all duration-300"
                    style={{ width: `${runProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Database Metrics Compare Table */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between flex-grow">
            <div>
              <h3 className="font-semibold text-slate-800 text-sm mb-4 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                <FileText className="w-4 h-4 text-slate-400" />
                Data Reduction Stats Ledger
              </h3>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Initial Raw Ingested Records</span>
                  <span className="font-mono text-slate-800 font-bold text-sm">{stats.rawRows} rows</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-amber-600 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Duplicate Entries Pruned
                  </span>
                  <span className="font-mono text-slate-600">-{stats.duplicateRows} rows</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-amber-600 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Missing CustomerIDs (Guest checkout)
                  </span>
                  <span className="font-mono text-slate-600">-{stats.nullCustomerRows} rows</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-orange-600 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                    Refund Cancellations Isolated
                  </span>
                  <span className="font-mono text-slate-600">-{stats.cancellationRows} rows</span>
                </div>
                <div className="h-[1px] bg-slate-100 my-2" />
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-indigo-600">Pure Retention Analytics Dataset</span>
                  <span className="font-mono text-indigo-600 text-sm">{stats.finalCleanRows} rows</span>
                </div>
              </div>
            </div>

            {stats.finalCleanRows > 0 && (
              <div className="mt-4 p-3.5 bg-indigo-50/50 border border-indigo-100/50 rounded-xl flex items-start gap-2.5">
                <AlertCircle className="w-4.5 h-4.5 text-indigo-600 mt-0.5 shrink-0" />
                <div className="text-[11px] text-indigo-800/90 leading-relaxed font-medium">
                  We dropped guests/duplicates to construct mathematically consistent monthly repeat pools.
                  Cancellation logs starting with 'C' are placed into memory to decrement actual RFM spend aggregates (so returns aren't counted as revenue value!).
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Raw Database Snapshot (First 8 Rows) */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-slate-800 text-md">Raw Transaction Log Sample (UCI Online Retail)</h3>
            <p className="text-xs text-slate-400">Previewing active transactional stream before deduplication or field cleanups</p>
          </div>
          <div className="text-xs bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg font-mono">
            Table: raw_online_retail
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-100 font-semibold text-[10px]">
                <th className="px-6 py-3.5">InvoiceNo</th>
                <th className="px-4 py-3.5">StockCode</th>
                <th className="px-6 py-3.5">Description</th>
                <th className="px-4 py-3.5 text-right">Quantity</th>
                <th className="px-6 py-3.5">InvoiceDate</th>
                <th className="px-4 py-3.5 text-right">UnitPrice</th>
                <th className="px-6 py-3.5">CustomerID</th>
                <th className="px-6 py-3.5">Country</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-slate-600">
              {rawTransactions.slice(10, 20).map((tx, idx) => {
                const isDirty = !tx.CustomerID || tx.Quantity < 0 || tx.InvoiceNo.startsWith("C");
                return (
                  <tr
                    key={idx}
                    className={`hover:bg-slate-50 transition-colors ${
                      isDirty ? "bg-amber-50/25 hover:bg-amber-50/50" : ""
                    }`}
                  >
                    <td className="px-6 py-3.5 font-semibold text-slate-700">
                      {tx.InvoiceNo.startsWith("C") ? (
                        <span className="text-rose-600 font-medium flex items-center gap-1">
                          <Flame className="w-3 h-3 text-rose-500" />
                          {tx.InvoiceNo}
                        </span>
                      ) : (
                        tx.InvoiceNo
                      )}
                    </td>
                    <td className="px-4 py-3.5">{tx.StockCode}</td>
                    <td className="px-6 py-3.5 font-sans whitespace-nowrap overflow-hidden max-w-[200px] text-ellipsis">
                      {tx.Description}
                    </td>
                    <td className={`px-4 py-3.5 text-right font-semibold ${tx.Quantity < 0 ? "text-rose-600" : "text-slate-600"}`}>
                      {tx.Quantity}
                    </td>
                    <td className="px-6 py-3.5 text-slate-400 whitespace-nowrap">
                      {tx.InvoiceDate.replace("T", " ").replace("Z", "")}
                    </td>
                    <td className="px-4 py-3.5 text-right">${tx.UnitPrice.toFixed(2)}</td>
                    <td className="px-6 py-3.5">
                      {tx.CustomerID ? (
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md text-[10px]">
                          {tx.CustomerID}
                        </span>
                      ) : (
                        <span className="text-amber-600 bg-amber-50 border border-amber-200/50 px-2 py-0.5 rounded-md text-[10px] font-medium">
                          NULL (guest)
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-sans">{tx.Country}</td>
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
