-- Seed initial products
INSERT INTO products (name, category, cost, selling_price, stock, sku, low_stock_threshold) VALUES
('Fresh Milk', 'Dairy', 2.50, 3.99, 45, 'DRY001', 20),
('Whole Wheat Bread', 'Bakery', 1.20, 2.49, 12, 'BKY001', 15),
('Organic Eggs (12 pack)', 'Dairy', 3.50, 5.99, 8, 'DRY002', 10),
('Bananas (lb)', 'Produce', 0.50, 0.99, 150, 'PRD001', 50),
('Ground Coffee', 'Beverages', 5.50, 8.99, 25, 'BEV001', 15),
('Chicken Breast (lb)', 'Meat', 4.50, 6.99, 5, 'MET001', 10),
('Orange Juice', 'Beverages', 2.50, 4.49, 30, 'BEV002', 20),
('Pasta', 'Pantry', 0.99, 1.99, 60, 'PNT001', 25)
ON CONFLICT (sku) DO NOTHING;
