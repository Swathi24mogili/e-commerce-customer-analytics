import os
import csv
import random
import datetime

def generate_online_retail_csv(output_path="online_retail.csv", size=10000):
    """
    Simulates a high-quality, realistic transactional retail database dataset matching the UCI Online Retail repository structure.
    Injects duplicates, missing customer entries, cancellations, and chronological purchase sequences.
    """
    print(f"Generating synthetic UCI retail transaction dataset with {size} raw transactions...")
    
    countries_pool = [
        ("United Kingdom", 0.75),
        ("Germany", 0.08),
        ("France", 0.06),
        ("EIRE", 0.04),
        ("Spain", 0.03),
        ("Netherlands", 0.02),
        ("Belgium", 0.02),
    ]
    
    # Active inventory products
    catalog = [
        ("85123A", "WHITE HANGING HEART T-LIGHT HOLDER", 2.55),
        ("22423", "REGENCY CAKESTAND 3 TIER", 12.75),
        ("84879", "ASSORTED COLOUR BIRD ORNAMENT", 1.69),
        ("47566", "PARTY BUNTING", 4.95),
        ("22720", "SET OF 3 BABUSHKA NESTING BOXES", 8.45),
        ("22197", "POPCORN HOLDER", 0.85),
        ("23203", "JUMBO BAG VINTAGE DOILY", 2.08),
        ("22960", "JAM MAKING SET WITH JARS", 4.25),
        ("22386", "JUMBO BAG PINK POLKADOT", 1.95),
        ("82482", "WOODEN PICTURE FRAME WHITE FINISH", 2.10),
        ("22841", "ROUND COMPOTIER BOWL", 3.80),
        ("21034", "REX CASH+CARRY JUMBO SHOPPER", 0.95),
    ]

    # Generate persistent customer keys
    customer_ids = [str(random.randint(12345, 18287)) for _ in range(350)]
    
    # Track assigned countries for customers to maintain mapping consistency
    customer_countries = {}
    for cid in customer_ids:
        cc_r = random.random()
        cumulative = 0
        assigned_country = "United Kingdom"
        for country, pct in countries_pool:
            cumulative += pct
            if cc_r <= cumulative:
                assigned_country = country
                break
        customer_countries[cid] = assigned_country

    start_date = datetime.datetime(2025, 1, 1, 8, 0, 0)
    
    raw_data = []
    
    # Let's write random records sequentially
    invoice_nums = []
    # Create distinct order numbers for groups
    for i in range(1200):
        invoice_nums.append(str(536365 + i))

    active_invoices = {}

    for i in range(size):
        # 1. Decide if guest checkout (missing CustomerID) has occurred
        is_guest = random.random() < 0.15 # 15% nulls
        
        cid = None if is_guest else random.choice(customer_ids)
        country = customer_countries[cid] if cid else "United Kingdom"
        
        # 2. Assign invoice details matching invoices grouping
        if cid and cid in active_invoices and random.random() < 0.6:
            inv = active_invoices[cid]["inv"]
            tx_dt = active_invoices[cid]["date"]
        else:
            inv = random.choice(invoice_nums)
            day_offset = random.randint(0, 363)
            sec_offset = random.randint(0, 32400) # Work hours
            tx_dt = start_date + datetime.timedelta(days=day_offset, seconds=sec_offset)
            if cid:
                active_invoices[cid] = {"inv": inv, "date": tx_dt}

        # 3. Handle duplicate records injection (approx 2% identical rows replication)
        is_exact_dup = i > 0 and random.random() < 0.02
        if is_exact_dup and raw_data:
            dup_record = raw_data[-1].copy()
            raw_data.append(dup_record)
            continue

        # 4. Deciding cancellations (approx 5% starting with 'C' with negative quantity)
        is_cancelled = random.random() < 0.04
        
        sku, desc, price = random.choice(catalog)
        qty = random.randint(1, 48)
        
        if is_cancelled:
            inv = "C" + inv
            qty = -qty

        raw_data.append({
            "InvoiceNo": inv,
            "StockCode": sku,
            "Description": desc,
            "Quantity": qty,
            "InvoiceDate": tx_dt.strftime("%Y-%m-%d %H:%M:%S"),
            "UnitPrice": price,
            "CustomerID": cid if cid else "",
            "Country": country
        })

    # Sort data chronologically to mimic live logging
    raw_data.sort(key=lambda x: x["InvoiceDate"])

    # Flush out onto dataset.csv file
    with open(output_path, "w", newline="", encoding="utf-8") as csvfile:
        fieldnames = ["InvoiceNo", "StockCode", "Description", "Quantity", "InvoiceDate", "UnitPrice", "CustomerID", "Country"]
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        
        writer.writeheader()
        for idx, row in enumerate(raw_data):
            writer.writerow(row)
            
    print(f"Dataset compiled and successfully written onto path: '{output_path}' with {len(raw_data)} logs!")

if __name__ == "__main__":
    generate_online_retail_csv()
