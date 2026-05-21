import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Import db & models to sync
import { sequelize, dbType, isMongoDBConnected } from './config/db.js';
import { Supplier, Item, Transaction } from './models/index.js';
import { seedDatabase } from './config/seed.js';
import { AuditLogModel } from './config/db.js';

// Import Simulation
import { simulationEngine } from './services/simulationEngine.js';

// Import Controllers
import * as itemController from './controllers/itemController.js';
import * as supplierController from './controllers/supplierController.js';
import * as orderController from './controllers/orderController.js';
import * as simulationController from './controllers/simulationController.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// --- Register REST Routes ---

// A. Items API
app.get('/api/items', itemController.getAllItems);
app.get('/api/items/:id', itemController.getItemById);
app.post('/api/items', itemController.createItem);
app.put('/api/items/:id', itemController.updateItem);
app.delete('/api/items/:id', itemController.deleteItem);

// B. Suppliers API
app.get('/api/suppliers', supplierController.getAllSuppliers);
app.get('/api/suppliers/:id', supplierController.getSupplierById);
app.post('/api/suppliers', supplierController.createSupplier);
app.put('/api/suppliers/:id', supplierController.updateSupplier);
app.delete('/api/suppliers/:id', supplierController.deleteSupplier);

// C. Purchase Orders API
app.get('/api/orders', orderController.getAllOrders);
app.get('/api/orders/:id', orderController.getOrderById);
app.post('/api/orders', orderController.createOrder);
app.put('/api/orders/:id/approve', orderController.approveOrder);
app.put('/api/orders/:id/send', orderController.sendOrder);
app.put('/api/orders/:id/receive', orderController.receiveOrder);

// D. Transactions (Stock Ledger) API
app.get('/api/transactions', async (req, res) => {
  try {
    const transactions = await Transaction.findAll({
      include: [{ model: Item, as: 'item', attributes: ['id', 'sku', 'name', 'category'] }],
      order: [['timestamp', 'DESC']],
      limit: 50
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// E. Audit Logs (Document Store) API
app.get('/api/logs', async (req, res) => {
  try {
    const logs = await AuditLogModel.findMany({}, 50);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// F. Simulation Controls API
app.get('/api/simulation/status', simulationController.getStatus);
app.post('/api/simulation/start', simulationController.startSimulation);
app.post('/api/simulation/stop', simulationController.stopSimulation);
app.post('/api/simulation/speed', simulationController.changeSpeed);
app.post('/api/simulation/spike', simulationController.triggerSpike);
app.post('/api/simulation/disrupt', simulationController.triggerDisrupt);
app.post('/api/simulation/reset', simulationController.resetSystem);

// --- Static Frontend Serving ---
// Serve frontend static assets in production
const clientBuildPath = path.join(__dirname, '../client/dist');
app.use(express.static(clientBuildPath));

// Fallback index.html route for client-side routing
app.get('*', (req, res, next) => {
  if (req.url.startsWith('/api')) {
    return next(); // Pass API routes to router
  }
  res.sendFile(path.join(clientBuildPath, 'index.html'), (err) => {
    if (err) {
      // If client build doesn't exist yet, return a simple welcome message
      res.status(200).send('ERP Inventory Management System API Server running. Build client (npm run build:client) to view dashboard.');
    }
  });
});

// --- System Startup & Initialization ---
async function bootstrap() {
  try {
    console.log('\nBootstrapping ERP System backend...');
    
    // Sync databases & seed initial dataset
    await seedDatabase();

    // Start Simulation loop automatically
    simulationEngine.start();
    
    // Launch Express server
    app.listen(PORT, () => {
      console.log(`\n======================================================`);
      console.log(`🚀 ERP INVENTORY API RUNNING ON: http://localhost:${PORT}`);
      console.log(`📦 Relational Engine: [${dbType.toUpperCase()}]`);
      console.log(`🍃 Document Engine:   [${isMongoDBConnected ? 'MONGODB' : 'LOCAL_JSON_FALLBACK'}]`);
      console.log(`⚙️  Automated MRP & Simulation Engine: ACTIVE`);
      console.log(`======================================================\n`);
    });
  } catch (error) {
    console.error('Bootstrap failed during startup:', error);
    process.exit(1);
  }
}

bootstrap();
