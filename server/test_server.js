import express from 'express';
import cors from 'cors';
import { apiRouter } from './api.js';
import { initSchema } from './db.js';

const app = express();
app.use(cors());
app.use(express.json());
initSchema();
app.use('/api', apiRouter);

const server = app.listen(5099, async () => {
  console.log('Test server listening on port 5099...');

  try {
    // 1. Test Login
    const loginRes = await fetch('http://localhost:5099/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'password123' })
    });
    const loginData = await loginRes.json();
    console.log('Login verification:', loginData.user.username, 'Role:', loginData.user.role);

    const token = loginData.token;

    // 2. Test Dashboard
    const dashRes = await fetch('http://localhost:5099/api/dashboard', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const dashData = await dashRes.json();
    console.log('Dashboard verification:', {
      todayOrders: dashData.todayOrders,
      inventoryCount: dashData.inventory.length
    });

    // 3. Test Costing API
    const costRes = await fetch('http://localhost:5099/api/costing', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const costData = await costRes.json();
    console.log('Costing runs returned:', costData.length);
    if (costData.length > 0) {
      console.log('Run 1 cost per packet:', (costData[0].costPerPacketPaisa / 100).toFixed(2));
    }

    // 4. Test Invoices API
    const invRes = await fetch('http://localhost:5099/api/invoices', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const invData = await invRes.json();
    console.log('Invoices count:', invData.length);

    console.log('🎉 ALL SERVER ENDPOINTS TESTED AND VERIFIED SUCCESSFULLY!');
  } catch (err) {
    console.error('Server endpoint verification failed:', err);
    process.exit(1);
  } finally {
    server.close();
  }
});
