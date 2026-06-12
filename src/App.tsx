/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import {
  Database,
  Grid,
  Sparkles,
  BarChart3,
  Lock,
  CheckCircle,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  BookOpen,
  FileCode
} from "lucide-react";
import { generateECommerceDataset } from "./data/rawDataset";
import {
  executeDataPipeline,
  calculateRfmMetrics,
  calculateCohortMatrix,
  calculateBusinessKPIs,
  calculateMonthlyChurnTrend,
  calculateCustomerSurvival,
  calculateProductPerformance
} from "./utils/analyticsEngine";
import { Transaction, CleanTransaction, RfmRecord, CohortData } from "./types";

import DataPipeline from "./components/DataPipeline";
import CohortAnalysis from "./components/CohortAnalysis";
import RfmAnalysis from "./components/RfmAnalysis";
import ExecutiveDashboard from "./components/ExecutiveDashboard";
import StreamlitWorkspace from "./components/StreamlitWorkspace";

export default function App() {
  const [activeTab, setActiveTab] = useState<"pipeline" | "dashboard" | "cohorts" | "rfm" | "streamlit">("pipeline");
  const [isDataCleaned, setIsDataCleaned] = useState<boolean>(false);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);

  // Raw database logs loaded inside state
  const [rawDataset, setRawDataset] = useState<Transaction[]>([]);
  const [rawStats, setRawStats] = useState({
    totalRows: 0,
    duplicateRows: 0,
    nullCustomerRows: 0,
    cancellationRows: 0,
    cleanRows: 0
  });

  // Sanitized state outputs synced from pipeline runner
  const [cleanTransactions, setCleanTransactions] = useState<CleanTransaction[]>([]);
  const [pipelineLogs, setPipelineLogs] = useState<string[]>([]);
  const [analyticsStats, setAnalyticsStats] = useState({
    rawRows: 0,
    duplicateRows: 0,
    nullCustomerRows: 0,
    cancellationRows: 0,
    finalCleanRows: 0
  });

  // Standard dataset programmatic bootstrapping on mount
  useEffect(() => {
    const data = generateECommerceDataset();
    setRawDataset(data.raw);
    setRawStats(data.stats);
  }, []);

  // Run ETL simulation
  const handleExecutePipeline = () => {
    setIsExecuting(true);
    
    // Simulate real database parsing lag
    setTimeout(() => {
      const results = executeDataPipeline(rawDataset);
      setCleanTransactions(results.clean);
      setPipelineLogs(results.pipelineLog);
      setAnalyticsStats(results.stats);
      setIsExecuting(false);
      setIsDataCleaned(true);
      // Automatically redirect to the executive dashboard for high-satisfaction outcome
      setActiveTab("dashboard");
    }, 2800);
  };

  // Perform full-stack analytical computations reactively when clean dataset unlocks!
  const computedAnalytics = useMemo(() => {
    if (!isDataCleaned || cleanTransactions.length === 0) {
      return null;
    }

    const rfm = calculateRfmMetrics(cleanTransactions, rawDataset);
    const cohorts = calculateCohortMatrix(cleanTransactions);
    const kpis = calculateBusinessKPIs(cleanTransactions, rfm);
    const churnTrend = calculateMonthlyChurnTrend(cleanTransactions);
    const survival = calculateCustomerSurvival(rfm);
    const productPerf = calculateProductPerformance(cleanTransactions);

    return {
      rfm,
      cohorts,
      kpis,
      churnTrend,
      survival,
      productPerf
    };
  }, [isDataCleaned, cleanTransactions, rawDataset]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* 1. Global Navigation Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-md shadow-indigo-600/20">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-none select-none">
                E-Commerce Retention & Churn Engine
              </h1>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5 select-none">
                Cohort Analytics & RFM Segmentation Portal
              </p>
            </div>
          </div>

          {/* User Profile Avatar */}
          <div className="flex items-center gap-2.5 bg-slate-800/50 border border-slate-800 rounded-full py-1 pl-3 pr-1">
            <div className="text-right">
              <div className="text-[10px] font-bold text-slate-200">Swathi Mogili</div>
              <div className="text-[8px] text-slate-500 font-mono">swathimogili2417@gmail.com</div>
            </div>
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-[11px] font-bold flex items-center justify-center border-2 border-slate-700 select-none">
              SM
            </div>
          </div>
        </div>
      </header>

      {/* 2. Platform Interactive Control Tabs Header */}
      <div className="bg-white border-b border-slate-250/60 sticky top-16 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex space-x-1 overflow-x-auto py-3 md:py-0 md:h-14 items-center">
            {/* Step 1: Data Source Tab */}
            <button
              onClick={() => setActiveTab("pipeline")}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-all shrink-0 ${
                activeTab === "pipeline"
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                  : "bg-white hover:bg-slate-50 text-slate-600 border-slate-100"
              }`}
            >
              <Database className="w-4 h-4" />
              <span>1. Data Pipeline Source</span>
              {isDataCleaned && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 fill-white" />}
            </button>

            <div className="h-6 w-[1px] bg-slate-205 shrink-0 mx-2" />

            {/* Step 2: Executive Dashboard Tab */}
            <button
              onClick={() => isDataCleaned && setActiveTab("dashboard")}
              disabled={!isDataCleaned}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-all shrink-0 ${
                activeTab === "dashboard"
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : isDataCleaned
                  ? "bg-white hover:bg-slate-50 text-slate-600 border-slate-100"
                  : "bg-slate-50 text-slate-400 border-slate-100 cursor-not-allowed opacity-50"
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>2. BI Executive Dashboard</span>
              {!isDataCleaned && <Lock className="w-3 h-3 text-slate-400" />}
            </button>

            {/* Step 3: Cohort Heatmap Tab */}
            <button
              onClick={() => isDataCleaned && setActiveTab("cohorts")}
              disabled={!isDataCleaned}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-all shrink-0 ${
                activeTab === "cohorts"
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : isDataCleaned
                  ? "bg-white hover:bg-slate-50 text-slate-600 border-slate-100"
                  : "bg-slate-50 text-slate-400 border-slate-100 cursor-not-allowed opacity-50"
              }`}
            >
              <Grid className="w-4 h-4" />
              <span>3. Cohort Retention Heatmap</span>
              {!isDataCleaned && <Lock className="w-3 h-3 text-slate-400" />}
            </button>

            {/* Step 4: RFM CRM Tab */}
            <button
              onClick={() => isDataCleaned && setActiveTab("rfm")}
              disabled={!isDataCleaned}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-all shrink-0 ${
                activeTab === "rfm"
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : isDataCleaned
                  ? "bg-white hover:bg-slate-50 text-slate-600 border-slate-100"
                  : "bg-slate-50 text-slate-400 border-slate-100 cursor-not-allowed opacity-50"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>4. RFM Segmentation Model</span>
              {!isDataCleaned && <Lock className="w-3 h-3 text-slate-400" />}
            </button>

            <div className="h-6 w-[1px] bg-slate-200 shrink-0 mx-2" />

            {/* Python / Streamlit Workspace Option */}
            <button
              onClick={() => setActiveTab("streamlit")}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-black rounded-xl border transition-all shrink-0 ${
                activeTab === "streamlit"
                  ? "bg-red-500 text-white border-red-500 shadow-sm shadow-red-500/10"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100/60"
              }`}
            >
              <FileCode className="w-4 h-4 text-red-500 fill-white" />
              <span>🐍 Python & MySQL Streamlit Workspace</span>
            </button>
          </div>

          {/* Quick status badge */}
          <div className="hidden md:flex items-center gap-2 shrink-0 py-3 md:py-0">
            {isDataCleaned ? (
              <span className="bg-emerald-50 text-emerald-800 border border-emerald-200/50 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Pipeline Active & Cleaned
              </span>
            ) : (
              <span className="bg-amber-50 text-amber-800 border border-amber-200/50 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-bounce" />
                Ingestion Staged & Waiting
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Primary Workspace Container */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 md:px-6 py-6 font-sans">
        {/* Lock Screen overlay on analytical views if dataset is not cleaned yet */}
        {!isDataCleaned && activeTab !== "pipeline" && activeTab !== "streamlit" ? (
          <div className="bg-white border border-slate-150 rounded-2xl p-12 text-center shadow-md flex flex-col items-center justify-center space-y-4 max-w-2xl mx-auto mt-10">
            <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500 shadow-xs mb-2">
              <Lock className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Analytical Modules Secured</h3>
            <p className="text-sm text-slate-500">
              To construct a proper cohort retention matrix and map detailed RFM indices, the transaction ledger must undergo exact deduplication and user guest matching.
            </p>
            <div className="flex gap-4 pt-4 shrink-0">
              <button
                onClick={() => setActiveTab("pipeline")}
                className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-2 transition-all shadow-md active:scale-98"
              >
                Go to ETL Pipeline Tab
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={handleExecutePipeline}
                disabled={isExecuting}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-505 text-white font-semibold text-xs flex items-center gap-2 transition-all shadow-md active:scale-98"
              >
                Auto-Run Pipeline Now
              </button>
            </div>
          </div>
        ) : (
          /* Render Active Interactive Modules */
          <div className="transition-all duration-300">
            {activeTab === "pipeline" && (
              <DataPipeline
                rawTransactions={rawDataset}
                cleanTransactions={cleanTransactions}
                pipelineLog={pipelineLogs}
                stats={isDataCleaned ? analyticsStats : rawStats}
                onExecute={handleExecutePipeline}
                isExecuting={isExecuting}
              />
            )}

            {activeTab === "dashboard" && computedAnalytics && (
              <ExecutiveDashboard
                kpis={computedAnalytics.kpis}
                churnTrend={computedAnalytics.churnTrend}
                survivalData={computedAnalytics.survival}
                productPerf={computedAnalytics.productPerf}
                cohorts={computedAnalytics.cohorts}
                cleanTransactions={cleanTransactions}
                rawTransactions={rawDataset}
              />
            )}

            {activeTab === "cohorts" && computedAnalytics && (
              <CohortAnalysis cohorts={computedAnalytics.cohorts} />
            )}

            {activeTab === "rfm" && computedAnalytics && (
              <RfmAnalysis rfmRecords={computedAnalytics.rfm} />
            )}

            {activeTab === "streamlit" && (
              <StreamlitWorkspace
                cleanTransactions={cleanTransactions}
                rawTransactions={rawDataset}
              />
            )}
          </div>
        )}
      </main>

      {/* 4. Business Intelligence Information Footer Footer */}
      <footer className="bg-white border-t border-slate-200/60 py-6 mt-12 text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-between gap-4 select-none">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4.5 h-4.5 text-slate-300" />
            <span>
              Business Intelligence Dashboard &bull; E-Commerce Analytics Suite
            </span>
          </div>
          <div className="text-[10px] font-mono text-slate-400">
            Observation Point Offset Index: 2025-12-20 &bull; Developer Sandbox Mode Active
          </div>
        </div>
      </footer>
    </div>
  );
}
