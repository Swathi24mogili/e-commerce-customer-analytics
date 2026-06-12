-- =====================================================================
-- MY SQL ANALYTICAL QUERIES FOR COHORT RETENTION & CUSTOMER RFM
-- =====================================================================

-- ---------------------------------------------------------------------
-- QUERY 1: TRANSACTIONAL DATA CLEANING & ETL INGESTION
-- ---------------------------------------------------------------------
-- This query removes exact duplicates, drops null CustomerIDs, and filters 
-- out negative quantities to produce the target clean table representation.

INSERT INTO clean_online_retail (InvoiceNo, StockCode, Description, Quantity, InvoiceDate, UnitPrice, CustomerID, Country)
SELECT DISTINCT 
    TRIM(InvoiceNo), 
    TRIM(StockCode), 
    TRIM(Description), 
    Quantity, 
    InvoiceDate, 
    UnitPrice, 
    TRIM(CustomerID), 
    TRIM(Country)
FROM raw_online_retail
WHERE CustomerID IS NOT NULL 
  AND TRIM(CustomerID) != ''
  AND Quantity > 0 
  AND UnitPrice > 0;


-- ---------------------------------------------------------------------
-- QUERY 2: COHORT ANALYSIS RETENTION MATRIX GIRD
-- ---------------------------------------------------------------------
-- Computes the core customer retention over time (Cohort Analytics).
-- Cohort month is determined by a customer's first purchase date.
-- Retention offsets represents subsequent months where the customer made a purchase.

WITH CohortBirth AS (
  -- Identify the cohort birth month for each unique customer account
  SELECT 
    CustomerID,
    MIN(InvoiceDate) as FirstPurchaseDate,
    DATE_FORMAT(MIN(InvoiceDate), '%Y-%m-01') as CohortMonth
  FROM clean_online_retail
  GROUP BY CustomerID
),

ActivityOffsets AS (
  -- Calculate offset months for each subsequent purchase relative to birth month
  SELECT 
    t.CustomerID,
    cb.CohortMonth,
    DATEDIFF(DATE_FORMAT(t.InvoiceDate, '%Y-%m-01'), cb.CohortMonth) / 30 AS MonthsElapsed
  FROM clean_online_retail t
  JOIN CohortBirth cb ON t.CustomerID = cb.CustomerID
),

CohortSizes AS (
  -- Count total unique customers recruited in each cohort
  SELECT 
    CohortMonth,
    COUNT(DISTINCT CustomerID) as InitialCohortSize
  FROM CohortBirth
  GROUP BY CohortMonth
),

RetentionCounts AS (
  -- Tally active recurring users for each relative month offset (Month 0 to 11)
  SELECT 
    CohortMonth,
    ROUND(MonthsElapsed) as MonthsElapsedIndex,
    COUNT(DISTINCT CustomerID) as ActiveReturningUsers
  FROM ActivityOffsets
  WHERE ROUND(MonthsElapsed) BETWEEN 0 AND 11
  GROUP BY CohortMonth, ROUND(MonthsElapsed)
)

SELECT 
  rc.CohortMonth,
  cs.InitialCohortSize,
  rc.MonthsElapsedIndex AS MoOffset,
  rc.ActiveReturningUsers,
  -- Calculate retention percentage rate (%)
  ROUND((rc.ActiveReturningUsers / cs.InitialCohortSize) * 100, 2) AS RetentionRatePercent
FROM RetentionCounts rc
JOIN CohortSizes cs ON rc.CohortMonth = cs.CohortMonth
ORDER BY rc.CohortMonth, rc.MonthsElapsedIndex;


-- ---------------------------------------------------------------------
-- QUERY 3: RFM CUSTOMER SEGMENTATION COMPILING
-- ---------------------------------------------------------------------
-- Calculates Recency, Frequency, and Monetary metrics for each customer.
-- R-Score: Days since last order relative to study snappoint (2025-12-31).
-- F-Score: Total number of distinct invoices (frequency).
-- M-Score: Cumulative expenditure (monetary).
-- Score bins are calculated using standard database quintiles (1-5 range).

WITH ClientMetrics AS (
  SELECT 
    CustomerID,
    Country,
    DATEDIFF('2025-12-31', MAX(InvoiceDate)) as RecencyVal,
    COUNT(DISTINCT InvoiceNo) as FrequencyVal,
    SUM(Quantity * UnitPrice) as MonetaryVal
  FROM clean_online_retail
  GROUP BY CustomerID, Country
),

ScoredMetrics AS (
  SELECT *,
    -- Recency: Closest purchase (low days) gets a higher R-score of 5.
    NTILE(5) OVER (ORDER BY RecencyVal DESC) as R_score,
    -- Frequency & Monetary: Larger purchase counts and spending gets higher scores of 5.
    NTILE(5) OVER (ORDER BY FrequencyVal ASC) as F_score,
    NTILE(5) OVER (ORDER BY MonetaryVal ASC) as M_score
  FROM ClientMetrics
),

DetailedSegments AS (
  SELECT *,
    -- Create double character coordinates representing customer relationship groups
    CONCAT(R_score, F_score) AS RFM_Coordinate,
    CASE
      -- Champions: Bought recently, order frequent, spend heavy (R: 4-5, F: 4-5, M: 4-5)
      WHEN R_score >= 4 AND F_score >= 4 AND M_score >= 4 THEN 'Champions'
      -- Loyal Customers: Frequent purchases, responsive with high monetary weights
      WHEN R_score >= 3 AND F_score >= 3 AND M_score >= 3 THEN 'Loyal Customers'
      -- At Risk: Spent big, but haven't purchased in a while (R <= 2, F >= 3, M >= 3)
      WHEN R_score <= 2 AND F_score >= 3 AND M_score >= 3 THEN 'At Risk'
      -- Lost: Inactive, infrequent, low value (R <= 1, F <= 2, M <= 2)
      WHEN R_score <= 1 AND F_score <= 2 AND M_score <= 2 THEN 'Lost'
      ELSE 'Need Attention'
    END as Customer_Segment
  FROM ScoredMetrics
)

SELECT 
  Customer_Segment,
  COUNT(*) as Customer_Count,
  ROUND(AVG(RecencyVal), 1) as Avg_Recency_Days,
  ROUND(AVG(FrequencyVal), 1) as Avg_Frequency_Orders,
  ROUND(AVG(MonetaryVal), 2) as Avg_Monetary_Spend,
  ROUND((COUNT(*) * 100.0) / (SELECT COUNT(*) FROM ClientMetrics), 2) AS Segment_Percentage
FROM DetailedSegments
GROUP BY Customer_Segment
ORDER BY Avg_Monetary_Spend DESC;
