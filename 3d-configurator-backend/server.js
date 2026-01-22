// server.js
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// PostgreSQL Verbindung (Supabase)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// ============= KUNDEN ENDPOINTS =============

app.post('/api/customers', async (req, res) => {
  const { email, name, phone } = req.body;
  
  if (!email || !name) {
    return res.status(400).json({ error: 'Email und Name sind erforderlich' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO customers (email, name, phone) VALUES ($1, $2, $3) RETURNING *',
      [email, name, phone]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      res.status(409).json({ error: 'Email bereits vorhanden' });
    } else {
      res.status(500).json({ error: 'Datenbankfehler' });
    }
  }
});

app.get('/api/customers/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM customers WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kunde nicht gefunden' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Datenbankfehler' });
  }
});

app.get('/api/customers/email/:email', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM customers WHERE email = $1', [req.params.email]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kunde nicht gefunden' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Datenbankfehler' });
  }
});

// ============= KONFIGURATIONS ENDPOINTS =============

// ============= KONFIGURATIONS ENDPOINTS =============

app.post('/api/configurations', async (req, res) => {
  const { 
    customer_id, 
    preset_name,
    model_id, 
    size_id, 
    quantity, 
    material_id,
    finish_id,
    base_id,
    packaging_id,
    shipping_id,
    layer_colors, 
    personalization,
    pricing, 
    status 
  } = req.body;
  
  if (!customer_id || !model_id || !size_id || !layer_colors) {
    return res.status(400).json({ 
      error: 'Kunden-ID, Modell-ID, Größen-ID und Farbkonfiguration sind erforderlich' 
    });
  }

  try {
    // VALIDIERUNG: Prüfe ob Customer existiert
    const customerCheck = await pool.query(
      'SELECT id FROM customers WHERE id = $1',
      [customer_id]
    );

    if (customerCheck.rows.length === 0) {
      console.error(`❌ Customer ID ${customer_id} existiert nicht in DB!`);
      return res.status(404).json({ 
        error: 'Customer nicht gefunden. Bitte melden Sie sich neu an.',
        code: 'CUSTOMER_NOT_FOUND'
      });
    }

    console.log(`✅ Customer ID ${customer_id} validiert`);

    const result = await pool.query(
      `INSERT INTO configurations 
       (customer_id, preset_name, model_id, size_id, quantity, 
        material_id, finish_id, base_id, packaging_id, shipping_id,
        layer_colors, personalization, pricing, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) 
       RETURNING *`,
      [
        customer_id,
        preset_name || 'Mein Design',
        model_id,
        size_id,
        quantity || 1,
        material_id,
        finish_id,
        base_id,
        packaging_id,
        shipping_id,
        JSON.stringify(layer_colors),
        JSON.stringify(personalization || []),
        JSON.stringify(pricing),
        status || 'draft'
      ]
    );
    
    console.log('✅ Konfiguration gespeichert:', result.rows[0].id);
    res.status(201).json(result.rows[0]);
    
  } catch (err) {
    console.error('❌ Fehler beim Speichern der Konfiguration:', err);
    res.status(500).json({ 
      error: 'Datenbankfehler', 
      details: err.message 
    });
  }
});

app.put('/api/configurations/:id', async (req, res) => {
  const { layer_colors, quantity, pricing, status } = req.body;
  
  try {
    const result = await pool.query(
      `UPDATE configurations 
       SET layer_colors = COALESCE($1, layer_colors),
           quantity = COALESCE($2, quantity),
           pricing = COALESCE($3, pricing),
           status = COALESCE($4, status),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5 RETURNING *`,
      [
        layer_colors ? JSON.stringify(layer_colors) : null,
        quantity,
        pricing ? JSON.stringify(pricing) : null,
        status,
        req.params.id
      ]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Konfiguration nicht gefunden' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Fehler beim Aktualisieren:', err);
    res.status(500).json({ error: 'Datenbankfehler' });
  }
});

app.get('/api/customers/:customerId/configurations', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, cu.name as customer_name, cu.email as customer_email
       FROM configurations c
       LEFT JOIN customers cu ON c.customer_id = cu.id
       WHERE c.customer_id = $1 
       ORDER BY c.created_at DESC`,
      [req.params.customerId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fehler beim Abrufen der Konfigurationen:', err);
    res.status(500).json({ error: 'Datenbankfehler' });
  }
});

app.get('/api/configurations/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, cu.name as customer_name, cu.email as customer_email
       FROM configurations c
       LEFT JOIN customers cu ON c.customer_id = cu.id
       WHERE c.id = $1`,
      [req.params.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Konfiguration nicht gefunden' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Fehler beim Abrufen der Konfiguration:', err);
    res.status(500).json({ error: 'Datenbankfehler' });
  }
});

// ============= BESTELL ENDPOINTS =============

app.post('/api/orders', async (req, res) => {
  const { 
    customer_id, 
    configuration_id,
    configuration_snapshot,
    quantity,
    unit_price,
    total_price,
    total_amount,
    shipping_address,
    billing_address,
    payment_method,
    notes,
    status
  } = req.body;
  
  if (!customer_id || !total_amount) {
    return res.status(400).json({ error: 'Kunden-ID und Gesamtbetrag sind erforderlich' });
  }

  const order_number = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  try {
    let snapshot = configuration_snapshot || null;
    if (!snapshot && configuration_id) {
      const configResult = await pool.query(
        'SELECT * FROM configurations WHERE id = $1',
        [configuration_id]
      );
      if (configResult.rows.length === 0) {
        return res.status(404).json({ error: 'Konfiguration nicht gefunden' });
      }
      snapshot = configResult.rows[0];
    }

    if (!snapshot) {
      return res.status(400).json({ error: 'Konfiguration-Snapshot ist erforderlich' });
    }

    const orderResult = await pool.query(
      `INSERT INTO orders 
       (customer_id, order_number, status, total_amount, shipping_address, billing_address, payment_method, notes) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        customer_id,
        order_number,
        status || 'pending',
        total_amount,
        shipping_address || null,
        billing_address || null,
        payment_method || null,
        notes || null
      ]
    );

    const order = orderResult.rows[0];
    const itemQuantity = quantity || snapshot.quantity || 1;
    const itemTotal = total_price || total_amount;
    const itemUnit = unit_price || (itemTotal / itemQuantity);

    const itemResult = await pool.query(
      `INSERT INTO order_items 
       (order_id, configuration_snapshot, quantity, unit_price, total_price) 
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        order.id,
        JSON.stringify(snapshot),
        itemQuantity,
        itemUnit,
        itemTotal
      ]
    );

    if (configuration_id) {
      await pool.query(
        'UPDATE configurations SET status = $1 WHERE id = $2',
        ['ordered', configuration_id]
      );
    }
    
    res.status(201).json({ order, items: [itemResult.rows[0]] });
  } catch (err) {
    res.status(500).json({ error: 'Datenbankfehler' });
  }
});

app.get('/api/customers/:customerId/orders', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT o.*, 
              COALESCE(json_agg(oi.* ORDER BY oi.id) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
       FROM orders o
       LEFT JOIN order_items oi ON o.id = oi.order_id
       WHERE o.customer_id = $1 
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [req.params.customerId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Datenbankfehler' });
  }
});

app.put('/api/orders/:id/status', async (req, res) => {
  const { status } = req.body;
  
  if (!status) {
    return res.status(400).json({ error: 'Status ist erforderlich' });
  }

  try {
    const result = await pool.query(
      'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bestellung nicht gefunden' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Datenbankfehler' });
  }
});

// DELETE Konfiguration
app.delete('/api/configurations/:id', async (req, res) => {
  try {
    // Prüfe ob Konfiguration existiert
    const check = await pool.query(
      'SELECT id FROM configurations WHERE id = $1',
      [req.params.id]
    );

    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Konfiguration nicht gefunden' });
    }

    // Lösche die Konfiguration
    const result = await pool.query(
      'DELETE FROM configurations WHERE id = $1 RETURNING *',
      [req.params.id]
    );

    console.log('✅ Konfiguration gelöscht:', req.params.id);
    res.json({ success: true, deleted: result.rows[0] });
  } catch (err) {
    console.error('❌ Fehler beim Löschen der Konfiguration:', err);
    res.status(500).json({ error: 'Datenbankfehler' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`Server läuft auf Port ${port}`);
});
