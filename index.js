// Import required packages
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

// Create Express app
const app = express();
app.use(express.json());
app.use(cors());

// MySQL connection setup
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '935986',  // 🔹 your MySQL password
  database: 'food_ordering'
});

// Connect to MySQL
db.connect(err => {
  if (err) {
    console.error('❌ MySQL connection error:', err.message);
  } else {
    console.log('✅ MySQL connected successfully');
  }
});

// Default route to test server
app.get('/', (req, res) => {
  res.send('Backend running!');
});

// Get all menu items
app.get('/menu', (req, res) => {
  db.query('SELECT * FROM menu', (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});

// Place an order
app.post('/orders', (req, res) => {
  const { user_id, items } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ message: "No items provided." });
  }

  // Insert into orders table
  db.query('INSERT INTO orders (user_id) VALUES (?)', [user_id], (err, result) => {
    if (err) return res.status(500).json({ error: err });

    const orderId = result.insertId;
    const orderItems = items.map(i => [orderId, i.menu_item_id, i.quantity]);

    // Insert items into order_items table
    db.query('INSERT INTO order_items (order_id, menu_item_id, quantity) VALUES ?', [orderItems], err2 => {
      if (err2) return res.status(500).json({ error: err2 });
      res.json({ message: 'Order placed successfully', orderId });
    });
  });
});

// Get all orders
app.get('/orders', (req, res) => {
  db.query('SELECT * FROM orders', (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});

// Start server
const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server started on http://localhost:${PORT}`));
