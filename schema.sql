-- ==========================================
-- MySQL SCHEMA DEFINITION FOR CUSTOMER ANALYTICS
-- ==========================================
-- This file defines the table schema for storing the raw online retail transactions.
-- It applies primary key constraints, defaults, and high-performance indexing for analytics query execution.

CREATE DATABASE IF NOT EXISTS retail_analytics_db;
USE retail_analytics_db;

-- Drop table if exists to enable clean imports
DROP TABLE IF EXISTS raw_online_retail;

CREATE TABLE raw_online_retail (
    id INT AUTO_INCREMENT PRIMARY KEY,
    InvoiceNo VARCHAR(20) NOT NULL COMMENT '6-digit integral number uniquely assigned to each transaction. If starting with C, indicates a cancellation.',
    StockCode VARCHAR(20) NOT NULL COMMENT 'Product code uniquely assigned to each distinct product.',
    Description VARCHAR(255) DEFAULT NULL COMMENT 'Product name description.',
    Quantity INT NOT NULL COMMENT 'Quantities of each product per transaction.',
    InvoiceDate DATETIME NOT NULL COMMENT 'The day and time when each transaction was generated.',
    UnitPrice DECIMAL(10, 2) NOT NULL COMMENT 'Product price per unit in USD sterling.',
    CustomerID VARCHAR(30) DEFAULT NULL COMMENT 'Customer number uniquely assigned to each client.',
    Country VARCHAR(100) NOT NULL DEFAULT 'United Kingdom' COMMENT 'The name of the country where each customer resides.',
    
    -- Composite index to accelerate deduplication queries
    INDEX idx_invoice_dedup (InvoiceNo, StockCode, Quantity, InvoiceDate, UnitPrice),
    -- Index to optimize customer queries, cohorts, and RFM calculation lookups
    INDEX idx_customer_lookup (CustomerID, InvoiceDate),
    -- Index to speed up country aggregation filters
    INDEX idx_country_filter (Country)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- AUDIT TABLE FOR SANITIZED ANALYTICS DATA
-- ==========================================

DROP TABLE IF EXISTS clean_online_retail;

CREATE TABLE clean_online_retail (
    InvoiceNo VARCHAR(20) NOT NULL,
    StockCode VARCHAR(20) NOT NULL,
    Description VARCHAR(255) DEFAULT NULL,
    Quantity INT NOT NULL,
    InvoiceDate DATETIME NOT NULL,
    UnitPrice DECIMAL(10, 2) NOT NULL,
    CustomerID VARCHAR(30) NOT NULL,
    Country VARCHAR(100) NOT NULL,
    
    PRIMARY KEY (InvoiceNo, StockCode, Quantity, InvoiceDate, CustomerID),
    INDEX idx_clean_cust (CustomerID),
    INDEX idx_clean_date (InvoiceDate)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
