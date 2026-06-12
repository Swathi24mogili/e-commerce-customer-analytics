# ==========================================
# ETL PIPELINE & CUSTOMER COMPONENT COMPUTATIONS
# ==========================================
# This script reads raw CSV transactions, performs full deduplication and data cleanups,
# and outputs RFM & Cohort matrices into memory/files using Pandas.

import pandas as pd
import numpy as np

def run_data_science_pipeline(csv_path="online_retail.csv"):
    """
    Simulates database pipelines under Pandas and exports analytical frames.
    """
    if not pd.io.common.file_exists(csv_path):
        print(f"Dataset clean failure: {csv_path} does not exist. Call generate_data.py first!")
        return None
        
    # --- PHASE 1: LOAD AND CLEAN RAW TRANSACTIONS ---
    df = pd.read_csv(csv_path)
    print(f"Data ingested. Raw row count: {len(df)}")

    # 1. Prune duplicates
    initial_cnt = len(df)
    df.drop_duplicates(inplace=True)
    dup_deleted = initial_cnt - len(df)
    print(f"1. Removed {dup_deleted} duplicates. Surviving: {len(df)}")

    # 2. Impute/Drop missing user identifiers (anonymous checkouts)
    # Cast CustomerID safely to prevent float formatting differences (e.g. 12345.0)
    df['CustomerID'] = df['CustomerID'].fillna("").astype(str).str.strip()
    df_with_id = df[df['CustomerID'] != ""].copy()
    nulls_dropped = len(df) - len(df_with_id)
    print(f"2. Dropped {nulls_dropped} guest checkouts with null Customer ID. Surviving: {len(df_with_id)}")

    # 3. Handle returned cancellations (negative Quantity represent refunds/cancellations)
    df_clean = df_with_id[(df_with_id['Quantity'] > 0) & (df_with_id['UnitPrice'] > 0)].copy()
    refunds_isolated = len(df_with_id) - len(df_clean)
    print(f"3. Placed {refunds_isolated} cancellations/adjustments into log buffer. Ingested clean rows: {len(df_clean)}")

    df_clean['InvoiceDate'] = pd.to_datetime(df_clean['InvoiceDate'])
    df_clean['LineTotal'] = df_clean['Quantity'] * df_clean['UnitPrice']

    # --- PHASE 2: CALCULATE CUSTOMER RETENTION COHORTS ---
    # Assign Cohort Month: earliest birth date of each unique client ID
    df_clean['CohortMonth'] = df_clean.groupby('CustomerID')['InvoiceDate'].transform('min').dt.to_period('M')
    df_clean['InvoicePeriod'] = df_clean['InvoiceDate'].dt.to_period('M')

    # Aggregate active clients
    cohort_group = df_clean.groupby(['CohortMonth', 'InvoicePeriod']).agg(n_customers=('CustomerID', 'nunique')).reset_index()
    # Calculate offset elapsed indices
    cohort_group['PeriodOffset'] = (cohort_group['InvoicePeriod'] - cohort_group['CohortMonth']).apply(lambda x: x.n)

    # Pivot into visual Matrix form
    cohort_pivot = cohort_group.pivot_table(index='CohortMonth', columns='PeriodOffset', values='n_customers')
    cohort_sizes = cohort_pivot.iloc[:, 0]
    # Division matrix provides the retention percentages (%)
    retention_matrix = cohort_pivot.divide(cohort_sizes, axis=0) * 100
    retention_matrix = retention_matrix.round(1)

    # --- PHASE 3: COMPUTE CUSTOMER RFM METRICS SEGMENTATION ---
    study_date = pd.to_datetime('2025-12-31')
    
    # Aggregate transaction properties per customer key
    rfm = df_clean.groupby('CustomerID').agg({
        'InvoiceDate': lambda x: (study_date - x.max()).days, # Recency (days since latest)
        'InvoiceNo': 'nunique',                              # Frequency (invoice count)
        'LineTotal': 'sum'                                   # Monetary value sum
    }).reset_index()
    
    rfm.columns = ['CustomerID', 'Recency', 'Frequency', 'Monetary']

    # Map scores 1-5 via standard pandas quintiles (qcut)
    rfm['RScore'] = pd.qcut(rfm['Recency'], 5, labels=[5, 4, 3, 2, 1])
    rfm['FScore'] = pd.qcut(rfm['Frequency'].rank(method='first'), 5, labels=[1, 2, 3, 4, 5])
    rfm['MScore'] = pd.qcut(rfm['Monetary'], 5, labels=[1, 2, 3, 4, 5])

    # CRM segment assigning logic
    def assign_crm_labels(row):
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

    rfm['Segment'] = rfm.apply(assign_crm_labels, axis=1)
    
    print("\n--- SANITIZATION & SEGMENTATION COMPLETED ---")
    print(rfm['Segment'].value_counts())
    
    # Save datasets for Streamlit loading speedups
    df_clean.to_csv("clean_retail_data.csv", index=False)
    rfm.to_csv("customer_rfm_segments.csv", index=False)
    retention_matrix.to_csv("cohort_retention_matrix.csv")
    print("Files 'clean_retail_data.csv', 'customer_rfm_segments.csv' saved successfully!")
    
    return df_clean, rfm, retention_matrix

if __name__ == "__main__":
    run_data_science_pipeline()
