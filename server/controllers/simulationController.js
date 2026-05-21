import { simulationEngine } from '../services/simulationEngine.js';
import { ItemSpecModel, AuditLogModel } from '../config/db.js';
import { sequelize, Supplier, Item, PurchaseOrder, Transaction } from '../models/index.js';
import { seedDatabase } from '../config/seed.js';

export const getStatus = (req, res) => {
  res.json(simulationEngine.getDashboardStats());
};

export const startSimulation = (req, res) => {
  simulationEngine.start();
  res.json({ message: 'Simulation running', stats: simulationEngine.getDashboardStats() });
};

export const stopSimulation = (req, res) => {
  simulationEngine.stop();
  res.json({ message: 'Simulation paused', stats: simulationEngine.getDashboardStats() });
};

export const changeSpeed = (req, res) => {
  const { speed } = req.body;
  simulationEngine.setSpeed(speed);
  res.json({ message: `Speed adjusted to ${speed}x`, stats: simulationEngine.getDashboardStats() });
};

export const triggerSpike = async (req, res) => {
  const { category } = req.body;
  if (!category) {
    return res.status(400).json({ message: 'Category is required for demand spike' });
  }
  await simulationEngine.triggerDemandSpike(category);
  res.json({ message: `Demand spike triggered for ${category}`, stats: simulationEngine.getDashboardStats() });
};

export const triggerDisrupt = async (req, res) => {
  const { supplierId } = req.body;
  if (!supplierId) {
    return res.status(400).json({ message: 'Supplier ID is required for logistics disruption' });
  }
  await simulationEngine.triggerSupplierDisruption(supplierId);
  res.json({ message: `Supplier logistics disrupted/normalized`, stats: simulationEngine.getDashboardStats() });
};

export const resetSystem = async (req, res) => {
  try {
    console.log('Resetting ERP system data...');
    simulationEngine.stop();
    
    // Reset simulation metrics
    simulationEngine.currentDay = 1;
    simulationEngine.disruptedSuppliers.clear();
    simulationEngine.demandSpikes = {};
    simulationEngine.stats = {
      totalSales: 0,
      totalRevenue: 0.0,
      totalOrdersPlaced: 0,
      totalOrdersReceived: 0,
      stockoutsTriggered: 0,
      cashBalance: 50000.00
    };

    // 1. Wipe relational database
    await sequelize.sync({ force: true });

    // 2. Wipe Document Database
    await ItemSpecModel.deleteMany({});
    await AuditLogModel.deleteMany({});

    // 3. Reseed database
    await seedDatabase();

    // Re-initialize/start at speed 1
    simulationEngine.start();

    res.json({ message: 'ERP System successfully reset and reseeded with default assets.', stats: simulationEngine.getDashboardStats() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
