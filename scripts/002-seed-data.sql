-- Insert the two users (Owner: Danda, Seller: POS)
-- Using simple hash for demo - in production use proper bcrypt
INSERT INTO users (username, password_hash, role, display_name) VALUES
  ('Danda', 'danda1234', 'owner', 'Owner - Danda'),
  ('POS', '1234', 'seller', 'Seller - POS')
ON CONFLICT (username) DO NOTHING;

-- Insert initial products
INSERT INTO products (id, name, category, cost, selling_price, stock, sku, low_stock_threshold) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Fresh Milk', 'Dairy', 2.50, 3.99, 45, 'DRY001', 20),
  ('00000000-0000-0000-0000-000000000002', 'Whole Wheat Bread', 'Bakery', 1.20, 2.49, 12, 'BKY001', 15),
  ('00000000-0000-0000-0000-000000000003', 'Organic Eggs (12 pack)', 'Dairy', 3.50, 5.99, 8, 'DRY002', 10),
  ('00000000-0000-0000-0000-000000000004', 'Bananas (lb)', 'Produce', 0.50, 0.99, 150, 'PRD001', 50),
  ('00000000-0000-0000-0000-000000000005', 'Ground Coffee', 'Beverages', 5.50, 8.99, 25, 'BEV001', 15),
  ('00000000-0000-0000-0000-000000000006', 'Chicken Breast (lb)', 'Meat', 4.50, 6.99, 5, 'MET001', 10),
  ('00000000-0000-0000-0000-000000000007', 'Orange Juice', 'Beverages', 2.50, 4.49, 30, 'BEV002', 20),
  ('00000000-0000-0000-0000-000000000008', 'Pasta', 'Pantry', 0.99, 1.99, 60, 'PNT001', 25)
ON CONFLICT (sku) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  cost = EXCLUDED.cost,
  selling_price = EXCLUDED.selling_price,
  stock = EXCLUDED.stock,
  low_stock_threshold = EXCLUDED.low_stock_threshold;
