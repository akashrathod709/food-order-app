const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2');

const app = express(); // <-- MUST be defined before routes
app.use(cors());
app.use(bodyParser.json());

// MySQL connection
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '935986',
  database: 'food_ordering'
});

db.connect(err => {
  if (err) {
    console.error('❌ MySQL connection error:', err.message);
    return;
  }
  console.log('✅ MySQL connected successfully');
});

// Test route
app.get('/', (req, res) => {
  res.send('🍔 Food Ordering Backend is running successfully!');
});

// ---- /menu route ----
app.get('/menu', (req, res) => {
  const query = 'SELECT * FROM menu_items';
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// ---- /order route ----
app.post('/order', (req, res) => {
  const { items } = req.body;
  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'No items in order' });
  }

  let total = 0;
  const promises = items.map(item => {
    return new Promise((resolve, reject) => {
      db.query(
        'SELECT price FROM menu_items WHERE id = ?',
        [item.menu_item_id],
        (err, results) => {
          if (err) reject(err);
          total += results[0].price * item.quantity;
          resolve();
        }
      );
    });
  });

  Promise.all(promises)
    .then(() => {
      db.query(
        'INSERT INTO orders (user_id, total_price) VALUES (?, ?)',
        [1, total],
        (err, result) => {
          if (err) return res.status(500).json({ error: err.message });
          const orderId = result.insertId;
          const orderItems = items.map(i => [orderId, i.menu_item_id, i.quantity]);
          db.query(
            'INSERT INTO order_items (order_id, menu_item_id, quantity) VALUES ?',
            [orderItems],
            (err) => {
              if (err) return res.status(500).json({ error: err.message });
              res.json({ message: 'Order placed successfully', orderId });
            }
          );
        }
      );
    })
    .catch(err => res.status(500).json({ error: err.message }));
});

// ---- /orders route ----
app.get('/orders', (req, res) => {
  const query = `
    SELECT o.id AS order_id, o.total_price, o.status, o.created_at,
           oi.menu_item_id, oi.quantity, m.name AS item_name, m.price AS item_price
    FROM orders o
    JOIN order_items oi ON o.id = oi.order_id
    JOIN menu_items m ON oi.menu_item_id = m.id
    ORDER BY o.id DESC
  `;

  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    const orders = {};
    results.forEach(row => {
      if (!orders[row.order_id]) {
        orders[row.order_id] = {
          orderId: row.order_id,
          totalPrice: row.total_price,
          status: row.status,
          createdAt: row.created_at,
          items: []
        };
      }
      orders[row.order_id].items.push({
        menu_item_id: row.menu_item_id,
        name: row.item_name,
        price: row.item_price,
        quantity: row.quantity
      });
    });

    res.json(Object.values(orders));
  });
});

// Start server
const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server started on http://localhost:${PORT}`));


