import { Supplier, Item, PurchaseOrder, POItem, Transaction } from '../models/index.js';
import { AuditLogModel } from '../config/db.js';

class SimulationEngine {
  constructor() {
    this.speed = 0; // 0 = Paused, 1 = 1 day/5s, 5 = 5 days/5s, 20 = 20 days/5s
    this.timer = null;
    this.currentDay = 1;
    
    // Active disruptions
    this.disruptedSuppliers = new Set(); // Supplier IDs undergoing delay disruptions
    this.demandSpikes = {}; // category -> daysRemaining
    
    // Statistics for the dashboard
    this.stats = {
      totalSales: 0,
      totalRevenue: 0.0,
      totalOrdersPlaced: 0,
      totalOrdersReceived: 0,
      stockoutsTriggered: 0,
      cashBalance: 50000.00 // Opening ERP cash reserve
    };
  }

  start() {
    if (this.timer) clearInterval(this.timer);
    
    this.speed = 1;
    // Ticker runs every 5 seconds
    this.timer = setInterval(() => this.tick(), 5000);
    
    AuditLogModel.create({
      actor: 'SYSTEM_SIMULATOR',
      action: 'SIMULATION_STARTED',
      details: { speed: this.speed, message: 'Real-time Supply & Demand simulation engine activated.' }
    });
    
    console.log('Simulation engine started.');
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.speed = 0;
    
    AuditLogModel.create({
      actor: 'SYSTEM_SIMULATOR',
      action: 'SIMULATION_PAUSED',
      details: { message: 'Simulation suspended by administration.' }
    });
    
    console.log('Simulation engine paused.');
  }

  setSpeed(factor) {
    this.speed = parseInt(factor, 10);
    if (this.speed === 0) {
      this.stop();
    } else {
      this.start();
      // Adjust interval if needed, or we just process multiple days per 5s tick!
      // Processing 'speed' number of simulated days inside each 5s tick is much cleaner and keeps UI smooth.
      console.log(`Simulation speed adjusted to ${this.speed}x (${this.speed} days per 5 seconds).`);
    }
  }

  async triggerDemandSpike(category) {
    this.demandSpikes[category] = 10; // Spike lasts 10 simulated days
    await AuditLogModel.create({
      actor: 'SYSTEM_SIMULATOR',
      action: 'DEMAND_SPIKE_TRIGGERED',
      details: { category, duration_days: 10, message: `Market shock! Demand spike triggered for ${category}. Sales probability tripled!` }
    });
  }

  async triggerSupplierDisruption(supplierId) {
    if (this.disruptedSuppliers.has(supplierId)) {
      this.disruptedSuppliers.delete(supplierId);
      await AuditLogModel.create({
        actor: 'SYSTEM_SIMULATOR',
        action: 'SUPPLIER_NORMALIZED',
        details: { supplierId, message: 'Supplier logistics normalized. Transport schedules restored.' }
      });
    } else {
      this.disruptedSuppliers.add(supplierId);
      await AuditLogModel.create({
        actor: 'SYSTEM_SIMULATOR',
        action: 'SUPPLIER_DISRUPTED',
        details: { supplierId, message: 'Logistics crisis! Supplier shipments delayed by 2x due to customs backlog.' }
      });
    }
  }

  async tick() {
    if (this.speed === 0) return;

    // We process 'this.speed' simulated days in this tick
    for (let d = 0; d < this.speed; d++) {
      await this.simulateOneDay();
    }
  }

  async simulateOneDay() {
    this.currentDay += 1;
    
    // Decrement demand spikes
    for (const cat in this.demandSpikes) {
      if (this.demandSpikes[cat] > 0) {
        this.demandSpikes[cat]--;
      } else {
        delete this.demandSpikes[cat];
      }
    }

    try {
      // 1. Simulate Client Sales (Demand)
      await this.simulateSales();

      // 2. Run Material Requirements Planning (MRP) for auto-procurement
      await this.runMRP();

      // 3. Simulate Shipping & Supply Delivery
      await this.simulateDeliveries();

    } catch (error) {
      console.error('Error during simulated business day:', error.message);
    }
  }

  async simulateSales() {
    const items = await Item.findAll({ where: { status: 'Active' } });
    
    for (const item of items) {
      // Calculate probability of sale
      let saleProbability = 0.15; // 15% standard daily chance of sale
      let saleQtyMultiplier = 1;

      // Apply category demand spike
      if (this.demandSpikes[item.category]) {
        saleProbability = 0.60; // 60% chance during demand spike!
        saleQtyMultiplier = 3;  // Larger purchase sizes!
      }

      if (Math.random() < saleProbability) {
        // We have a sale!
        const baseQty = Math.floor(Math.random() * 4) + 1; // 1 to 4 units standard
        const qtySold = baseQty * saleQtyMultiplier;
        
        if (item.currentStock >= qtySold) {
          // Normal sale fulfillment
          item.currentStock -= qtySold;
          if (item.currentStock === 0) {
            item.status = 'Out of Stock';
          }
          await item.save();

          // Financial calculation
          const revenue = parseFloat((qtySold * item.sellingPrice).toFixed(2));
          this.stats.totalSales += qtySold;
          this.stats.totalRevenue = parseFloat((this.stats.totalRevenue + revenue).toFixed(2));
          this.stats.cashBalance = parseFloat((this.stats.cashBalance + revenue).toFixed(2));

          // Log Transaction
          await Transaction.create({
            itemId: item.id,
            transactionType: 'OUT_SALE',
            quantity: -qtySold,
            notes: `Fulfillment of outbound retail sales order. Revenue: $${revenue}`,
            performedBy: 'SYSTEM_SIMULATOR'
          });

          // Log system activity occasionally or on zero-stock
          if (item.currentStock === 0) {
            await AuditLogModel.create({
              actor: 'SYSTEM_STOCK_CONTROLLER',
              action: 'ITEM_OUT_OF_STOCK',
              details: { sku: item.sku, name: item.name, message: `${item.name} (${item.sku}) is fully depleted. Status shifted to Out of Stock.` }
            });
            this.stats.stockoutsTriggered++;
          }
        } else {
          // Stockout event! Customer wants to buy but warehouse is dry
          this.stats.stockoutsTriggered++;
          await AuditLogModel.create({
            actor: 'SYSTEM_SALES',
            action: 'RETAIL_SALE_FAILED_STOCKOUT',
            details: {
              sku: item.sku,
              requested_qty: qtySold,
              available_qty: item.currentStock,
              message: `Missed sale of ${qtySold} units for ${item.name}. Stockout alert!`
            }
          });
        }
      }
    }
  }

  async runMRP() {
    const items = await Item.findAll({ where: { status: ['Active', 'Out of Stock'] } });
    
    for (const item of items) {
      // Check if stock is below minimum safety level
      if (item.currentStock < item.minStockLevel) {
        // Check if there is already an active (Draft, Approved, or Sent) Purchase Order containing this item
        const existingPO = await PurchaseOrder.findOne({
          where: {
            supplierId: item.supplierId,
            status: ['Draft', 'Approved', 'Sent']
          },
          include: [{
            model: POItem,
            as: 'orderItems',
            where: { itemId: item.id }
          }]
        });

        if (!existingPO) {
          // No active reorder found. We must generate a procurement order!
          const orderQty = item.maxStockLevel - item.currentStock; // Replenish back to cap
          const cost = parseFloat((orderQty * item.purchasePrice).toFixed(2));

          console.log(`MRP Triggered for ${item.sku}: Reordering ${orderQty} units.`);

          // Check if there is a general Draft PO for this supplier that we can append to, 
          // or create a new Draft PO.
          let draftPO = await PurchaseOrder.findOne({
            where: {
              supplierId: item.supplierId,
              status: 'Draft'
            }
          });

          if (!draftPO) {
            const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
            const poNumber = `PO-${dateStr}-${rand}`;

            draftPO = await PurchaseOrder.create({
              poNumber,
              supplierId: item.supplierId,
              status: 'Draft',
              totalAmount: 0.00
            });
            this.stats.totalOrdersPlaced++;
          }

          // Create PO line item
          await POItem.create({
            purchaseOrderId: draftPO.id,
            itemId: item.id,
            quantity: orderQty,
            unitPrice: item.purchasePrice
          });

          // Update PO totals
          draftPO.totalAmount = parseFloat((parseFloat(draftPO.totalAmount) + cost).toFixed(2));
          await draftPO.save();

          // Auto-approve and send the PO to simulate fully automated SAP replenishment!
          // In real life, managers approve it. Let's automatically advance it to "Sent" to simulate transport.
          draftPO.status = 'Approved';
          await draftPO.save();

          // Deduct from cash balance immediately as committed capital
          this.stats.cashBalance = parseFloat((this.stats.cashBalance - cost).toFixed(2));

          // Set lead delivery date (simulated lead time: 3 to 6 days. Delayed to 6 to 12 if supplier is disrupted!)
          const baseLead = Math.floor(Math.random() * 4) + 3; // 3-6 days
          const leadTime = this.disruptedSuppliers.has(item.supplierId) ? baseLead * 2 : baseLead;
          
          const deliveryDate = new Date();
          deliveryDate.setDate(deliveryDate.getDate() + leadTime);
          
          draftPO.status = 'Sent';
          draftPO.deliveryDate = deliveryDate;
          await draftPO.save();

          await AuditLogModel.create({
            actor: 'SYSTEM_MRP_DAEMON',
            action: 'MRP_AUTO_REORDER_SENT',
            details: {
              poNumber: draftPO.poNumber,
              sku: item.sku,
              quantity: orderQty,
              cost: cost,
              lead_time_days: leadTime,
              message: `Material Requirements Planning auto-ordered ${orderQty} units of ${item.sku} from Supplier. Committed: $${cost}`
            }
          });
        }
      }
    }
  }

  async simulateDeliveries() {
    // Look for all POs that have been Sent but not yet Received
    const sentOrders = await PurchaseOrder.findAll({
      where: { status: 'Sent' },
      include: [{ model: POItem, as: 'orderItems', include: [{ model: Item, as: 'item' }] }]
    });

    const now = new Date();

    for (const po of sentOrders) {
      // Check if delivery date has passed
      const deliveryDate = new Date(po.deliveryDate);
      
      // If delivery date has reached or passed in simulated time:
      // Since each tick simulates 1 or more days, let's trigger arrival!
      // In this simple engine, we simulate transit decrement or comparison.
      if (deliveryDate <= now || Math.random() < 0.25) { // 25% chance of delivery arrival per simulated day if date not fully reached
        
        console.log(`Purchase Order ${po.poNumber} has arrived at warehouse!`);
        
        po.status = 'Received';
        await po.save();

        this.stats.totalOrdersReceived++;

        for (const line of po.orderItems) {
          const item = line.item;
          
          // Add stock
          const oldStock = item.currentStock;
          item.currentStock += line.quantity;
          line.receivedQuantity = line.quantity;
          
          if (item.currentStock > 0 && item.status === 'Out of Stock') {
            item.status = 'Active';
          }
          await item.save();
          await line.save();

          // Log transaction
          await Transaction.create({
            itemId: item.id,
            transactionType: 'IN_PO',
            quantity: line.quantity,
            referenceId: po.poNumber,
            notes: `Fulfillment shipment delivery from Purchase Order ${po.poNumber}`,
            performedBy: 'SYSTEM_RECEIVING'
          });

          await AuditLogModel.create({
            actor: 'SYSTEM_WAREHOUSE_RECEIVING',
            action: 'STOCK_REPLENISHMENT_ARRIVED',
            details: {
              poNumber: po.poNumber,
              sku: item.sku,
              quantity_received: line.quantity,
              new_stock_level: item.currentStock,
              message: `Procurement shipment arrived: ${line.quantity} units of ${item.name} received and placed in storage.`
            }
          });
        }
      }
    }
  }

  getDashboardStats() {
    return {
      speed: this.speed,
      currentDay: this.currentDay,
      stats: this.stats,
      activeDisruptions: Array.from(this.disruptedSuppliers),
      activeDemandSpikes: this.demandSpikes
    };
  }
}

export const simulationEngine = new SimulationEngine();
export default simulationEngine;
