CREATE TABLE inventory (
sku text NOT NULL,
size numeric(5,2) NOT NULL,
price_rub integer NOT NULL CHECK (price_rub > 0),
available integer NOT NULL CHECK (available >= 0),
PRIMARY KEY (sku,size)
);
CREATE TABLE orders (
id uuid PRIMARY KEY,
created_at timestamptz NOT NULL DEFAULT now(),
status text NOT NULL DEFAULT 'pending',
customer jsonb NOT NULL,
amount_rub bigint NOT NULL CHECK(amount_rub>0)
);
CREATE TABLE order_items (
order_id uuid REFERENCES orders(id),
sku text NOT NULL,
size numeric(5,2) NOT NULL,
price_rub integer NOT NULL,
quantity integer NOT NULL CHECK(quantity>0),
PRIMARY KEY (order_id,sku,size),
FOREIGN KEY(sku,size) REFERENCES inventory(sku,size)
);
