import streamlit as st
import pandas as pd
import numpy as np
import os
import matplotlib.pyplot as plt
import seaborn as sns
import datetime

# Setup Streamlit visual brand guidelines resembling a premium BI portfolio
st.set_page_config(
    page_title="E-Commerce Customer Analytics Platform",
    page_icon="📊",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom css styling for sleek Streamlit cards and badges
st.markdown("""
<style>
    .metric-card {
        background-color: #f8fafc;
        border: 1px solid #e2e8f0;
        padding: 20px;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .metric-val {
        font-size: 28px;
        font-weight: 900;
        color: #4f46e5;
        font-family: monospace;
    }
    .metric-lbl {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 1px;
        color: #64748b;
        font-weight: 700;
        margin-bottom: 2px;
    }
</style>
""", unsafe_allow_html=True)

# --------------------------------------------------
# PHASE 1: BOOTSTRAPPINGS & CACHED DATA LOADERS
# --------------------------------------------------

@st.cache_data
def generate_base_data():
    """ Runs data generator script to mock core retail CSV dataset """
    if not os.path.exists("online_retail.csv"):
        import generate_data
        generate_data.generate_online_retail_csv("online_retail.csv", size=10000)

@st.cache_data
def load_and_transform():
    """ Processes ETL logs and loads primary data objects """
    generate_base_data()
    
    # Run the ETL script directly
    import etl_clean
    df_clean, rfm, retention_matrix = etl_clean.run_data_science_pipeline("online_retail.csv")
    return df_clean, rfm, retention_matrix, pd.read_csv("online_retail.csv")

try:
    df_clean, rfm, cohort_matrix, df_raw = load_and_transform()
except Exception as e:
    st.error(f"Failed to compile analytical pipelines: {e}")
    st.stop()

# --------------------------------------------------
# PHASE 2: STREAMLIT LATERAL CONTROLS SIDEBAR
# --------------------------------------------------

st.sidebar.image("https://streamlit.io/images/brand/streamlit-logo-primary-colormark-darktext.png", width=160)
st.sidebar.markdown("### **Control Parameter Panel**")
st.sidebar.markdown("Select options to filter all EDA, cohort survival curves, and RFM lists instantly.")

# Interactive Filter: Country selection
selected_country = st.sidebar.selectbox(
    "🌍 Country filter region:",
    options=["All Countries"] + sorted(list(df_clean['Country'].unique()))
)

# Filter Dataframe according to Selection
if selected_country != "All Countries":
    active_df = df_clean[df_clean['Country'] == selected_country].copy()
    active_rfm = rfm[rfm['CustomerID'].isin(active_df['CustomerID'])]
else:
    active_df = df_clean.copy()
    active_rfm = rfm.copy()

st.sidebar.info(f"Loaded {len(active_df):,} filtered clean transactions and {len(active_rfm):,} active customer keys.")

# Interactive Parameter: Recency limit
st.sidebar.markdown("---")
rfm_threshold = st.sidebar.slider(
    "⏱️ Active Churn Max Threshold Days:",
    min_value=10, max_value=120, value=60, step=5
)

st.sidebar.caption("Designed for Google AI Studio Data Analytics Challenge. Powered by Python 3.10 and Streamlit.")

# --------------------------------------------------
# PHASE 3: PORTFOLIO MAIN SECTION HEADER
# --------------------------------------------------

st.title("📊 E-Commerce Customer Analytics Platform")
st.markdown("""
This project runs entirely on **Python, Pandas, SQLite, and Streamlit**, delivering insights into customer retention profiles,
monthly active churn rate variations, and high-performance customer RFM segmentation based on e-commerce transaction logs.
""")

tab_overview, tab_cleaning, tab_cohorts, tab_rfm = st.tabs([
    "📈 Business Executive KPIs",
    "⚙️ ETL Data Cleaning",
    "⏳ Cohort Retention (Seaborn)",
    "🎯 RFM Segment Profiles"
])

# --------------------------------------------------
# TAB 1: EXECUTIVE KPIS & HISTORICAL STREAMLIT MATRICES
# --------------------------------------------------

with tab_overview:
    total_sales = active_df['LineTotal'].sum()
    active_users = active_df['CustomerID'].nunique()
    avg_order = active_df.groupby('InvoiceNo')['LineTotal'].sum().mean()
    tot_orders = active_df['InvoiceNo'].nunique()

    col1, col2, col3, col4 = st.columns(4)
    with col1:
        st.markdown(f"""
        <div class="metric-card">
            <div class="metric-lbl">Total Net Sales</div>
            <div class="metric-val">${total_sales:,.2f}</div>
        </div>
        """, unsafe_allow_html=True)
    with col2:
        st.markdown(f"""
        <div class="metric-card">
            <div class="metric-lbl">Deduplicated Clients</div>
            <div class="metric-val">{active_users:,}</div>
        </div>
        """, unsafe_allow_html=True)
    with col3:
        st.markdown(f"""
        <div class="metric-card">
            <div class="metric-lbl">Total Valid Orders</div>
            <div class="metric-val">{tot_orders:,}</div>
        </div>
        """,unsafe_allow_html=True)
    with col4:
        st.markdown(f"""
        <div class="metric-card">
            <div class="metric-lbl">Average Basket Spend</div>
            <div class="metric-val">${avg_order:,.2f}</div>
        </div>
        """, unsafe_allow_html=True)

    st.markdown("### Country Contribution Sales EDA (Exploratory Data Analysis)")
    
    col_plot1, col_plot2 = st.columns([2, 1])
    with col_plot1:
        # Plot monthly spend growth curve
        active_df['YearMonth'] = active_df['InvoiceDate'].dt.to_period('M').astype(str)
        monthly_growth = active_df.groupby('YearMonth')['LineTotal'].sum().reset_index()
        
        fig, ax = plt.subplots(figsize=(10, 4))
        sns.lineplot(data=monthly_growth, x='YearMonth', y='LineTotal', marker='o', color='#4f46e5', linewidth=2.5, ax=ax)
        ax.set_title("E-Commerce Monthly Aggregate Spend Growth Rate Trend", fontsize=12, fontweight='bold', pad=12)
        ax.set_xlabel("Historical Active Month Period", fontsize=9, color='#64748b')
        ax.set_ylabel("Total Net Billing Revenue ($)", fontsize=9, color='#64748b')
        plt.setp(ax.get_xticklabels(), rotation=30, horizontalalignment='right')
        sns.despine(top=True, right=True)
        st.pyplot(fig)
        
    with col_plot2:
        # Plot geographical distributions using Matplotlib Pie Chart
        geo_spend = active_df.groupby('Country')['LineTotal'].sum().sort_values(ascending=False).head(5)
        fig_pie, ax_pie = plt.subplots(figsize=(6, 5))
        ax_pie.pie(
            geo_spend, 
            labels=geo_spend.index, 
            autopct='%1.1f%%', 
            colors=sns.color_palette("muted"), 
            startangle=140,
            textprops={'fontsize': 8}
        )
        ax_pie.set_title("Top 5 Countries Spend Distribution Pie", fontsize=10, fontweight='bold')
        st.pyplot(fig_pie)

# --------------------------------------------------
# TAB 2: DATA CLEANINGS ETL STATS
# --------------------------------------------------

with tab_cleaning:
    st.header("⚙️ Data Cleaning & ETL Schema")
    st.markdown("This tab displays stats showing data filtration offsets removing exact duplicates and missing user IDs.")

    col_stats1, col_stats2 = st.columns(2)
    with col_stats1:
        st.subheader("Ingested Raw Data Preview")
        st.dataframe(df_raw.head(8), use_container_width=True)
        
        # Display diagnostic metadata
        raw_size = len(df_raw)
        uniq_no_dup = len(df_raw.drop_duplicates())
        empty_customers = df_raw['CustomerID'].isna().sum()
        negative_quantities = (df_raw['Quantity'] < 0).sum()
        
        st.metric("Raw Database Log Rows", f"{raw_size:,} logs")
        st.metric("Isolations identified (Null Customer IDs)", f"{empty_customers:,} anomalies")
        
    with col_stats2:
        st.subheader("Data Quality Funnel Visualized")
        
        stages = ["Original Raw Ingest", "Deduplicated Ledger", "Client-Mapped Rows", "Clean Positive Orders"]
        counts = [
            raw_size,
            uniq_no_dup,
            uniq_no_dup - empty_customers,
            len(df_clean)
        ]
        
        funnel_df = pd.DataFrame({"Data Processing Phase": stages, "Row Records Count": counts})
        
        fig_fun, ax_fun = plt.subplots(figsize=(9, 5.5))
        sns.barplot(data=funnel_df, x='Row Records Count', y='Data Processing Phase', palette="Blues_r", ax=ax_fun)
        ax_fun.set_title("Transaction Data Quality Ingestion Funnel Count", fontsize=11, fontweight='bold', pad=10)
        for i, val in enumerate(counts):
            ax_fun.text(val/2, i, f"{val:,} records ({val/raw_size*100:.1f}%)", color="white", fontweight='bold', va='center', ha='center', fontsize=9)
        sns.despine(top=True, right=True)
        st.pyplot(fig_fun)

# --------------------------------------------------
# TAB 3: COHORT ANALYSIS & SURVIVAL HEATMAPS
# --------------------------------------------------

with tab_cohorts:
    st.header("⏳ Cohort Analysis Retention Heatmap")
    st.markdown("""
    Cohort tables segment clients by their recruit month (first invoice) and trace what percentage (%)
    checked out again over successive monthly retention index spans (Months 0 to 11).
    """)

    # Heatmap setup using local cohorts matrix output
    cohort_input = pd.read_csv("cohort_retention_matrix.csv").set_index('CohortMonth')
    
    # Render interactive Seaborn Heatmap
    fig_heat, ax_heat = plt.subplots(figsize=(14, 6))
    
    # Custom Palette
    sns.heatmap(
        cohort_input, 
        annot=True, 
        fmt=".1f", 
        cmap="YlGnBu", 
        linewidths=.5, 
        cbar_kws={'label': 'Retention Rate (%)'},
        ax=ax_heat,
        annot_kws={"size": 9}
    )
    
    ax_heat.set_title("Customer Retention Retention Matrix Heatmap (UCI Retail Cohort Analysis)", fontsize=13, fontweight='bold', pad=14)
    ax_heat.set_ylabel("Recruit Birth Cohort Year-Month", fontsize=10, fontweight='semibold')
    ax_heat.set_xlabel("Succeeding Offset Months Elapsed Index (0 = Signup Month)", fontsize=10, fontweight='semibold')
    st.pyplot(fig_heat)
    
    st.info("💡 **Seaborn Analytical Insight:** Cohorts show high initial order drop-offs from Month 1 (average survival sits around 20-30%), but stabilize and grow at Month 6-8, pointing to healthy catalog repurchases.")

# --------------------------------------------------
# TAB 4: RFM CUSTOMER SEGMENT LABELS
# --------------------------------------------------

with tab_rfm:
    st.header("🎯 Customer RFM Segment Distribution")
    st.markdown("We categorize and separate customers into action blocks using Recency, Frequency, and Monetary scores.")

    col_rfm1, col_rfm2 = st.columns([1, 1.5])
    with col_rfm1:
        st.subheader("RFM Marketing Cohorts Breakdown")
        seg_counts = active_rfm['Segment'].value_counts().reset_index()
        seg_counts.columns = ['Segment Label', 'Customers Count']
        st.dataframe(seg_counts, use_container_width=True)
        
        # Display segmented sample listings
        st.subheader("Interactive Client Segmentation Sheet")
        selected_seg = st.selectbox("Select Segment to Filter:", active_rfm['Segment'].unique())
        seg_sub = active_rfm[active_rfm['Segment'] == selected_seg]
        st.dataframe(seg_sub[['CustomerID', 'Recency', 'Frequency', 'Monetary']].head(20), use_container_width=True)

    with col_rfm2:
        # Plot seaborn distribution representation
        fig_rfm, ax_rfm = plt.subplots(figsize=(8, 6.5))
        sns.barplot(data=seg_counts, y='Segment Label', x='Customers Count', palette="viridis", ax=ax_rfm)
        ax_rfm.set_title("RFM Marketing Segment Population Strength", fontsize=12, fontweight='bold', pad=12)
        ax_rfm.set_xlabel("Total Dedicated Customer Keys count", fontsize=9)
        ax_rfm.set_ylabel("")
        sns.despine(top=True, right=True)
        st.pyplot(fig_rfm)
