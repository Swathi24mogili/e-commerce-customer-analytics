# 📊 E-Commerce Customer Analytics Platform
### Interactive Cohort Retention & RFM Segmentation Dashboard

This workspace delivers a complete data science sandbox project built entirely using **Python (Pandas), SQL (MySQL & SQLite syntax), Matplotlib & Seaborn, and Streamlit**. It removes the complexity of low-level web-servers by running as a highly optimized, interactive analytical interface.

---

## 📂 Project Directory Structure

Your workspace contains the following production-ready coding modules:
*   `generate_data.py`: Programmatic script that compiles a 10,000-transaction UCI Retail CSV log dataset, complete with nested duplicates, null identifiers, and cancelled order keys.
*   `schema.sql`: High-performance MySQL structure, indices, and database constraints.
*   `analytical_queries.sql`: Clean SQL statements to deduplicate database rows, aggregate birth cohorts, and score RFM parameters.
*   `etl_clean.py`: Clean Pandas script managing duplicates, and outputting analytical matrices.
*   `app.py`: Standard Streamlit application initializing cached inputs and generating beautiful analytics heatmaps and growth curves.

---

## 🚀 Native Local Execution (2-Minute Quickstart)

To run this complete Python dashboard natively on your local computer, open your system terminal and execute the following quick commands:

### Step 1: Clone or extract this workspace folder
Ensure python 3.9+ is installed.

### Step 2: Install required libraries
```bash
pip install pandas numpy streamlit matplotlib seaborn sqlalchemy
```

### Step 3: Run the program scripts
1.  **Generate the raw dataset**:
    ```bash
    python generate_data.py
    ```
    This outputs `online_retail.csv` representing messy transactions.

2.  **Execute the ETL analytical pipeline**:
    ```bash
    python etl_clean.py
    ```
    Creates the optimized aggregates `cohort_retention_matrix.csv` and `customer_rfm_segments.csv`.

3.  **Boot up your local Streamlit Web Dashboard**:
    ```bash
    streamlit run app.py
    ```

Streamlit will automatically open a local web link (usually at `http://localhost:8501`) displaying all dashboards, Seaborn heatmaps, and transaction funnel visualizers immediately!

---

## 🛢️ MySQL/Database Migration Setup

To load this transactional dataset into a production MySQL server, follow these database queries:

1.  Open your MySQL Client tool (e.g., MySQL Workbench, DBeaver) and establish connection.
2.  Import and execute `schema.sql` to initialize databases and optimize analytics indices.
3.  Load the generated `online_retail.csv` into the `raw_online_retail` table using your client's Import Wizard or SQL Load commands:
    ```sql
    LOAD DATA INFILE '/path/to/online_retail.csv'
    INTO TABLE raw_online_retail
    FIELDS TERMINATED BY ',' 
    ENCLOSED BY '"'
    LINES TERMINATED BY '\n'
    IGNORE 1 ROWS
    (InvoiceNo, StockCode, Description, Quantity, InvoiceDate, UnitPrice, @CustomerID, Country)
    SET CustomerID = NULLIF(TRIM(@CustomerID), '');
    ```
4.  Execute the script commands inside `analytical_queries.sql` to observe database calculations computed directly on your server!
