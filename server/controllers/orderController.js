import { PurchaseOrder, POItem, Item, Supplier, Transaction } from '../models/index.js';
import { AuditLogModel } from '../config/db.js';
import { simulationEngine } from '../services/simulationEngine.js';

export const getAllOrders = async (req, res) => {
  try {
    const orders = await PurchaseOrder.findAll({
      include: [
        { model: Supplier, as: 'supplier', attributes: ['id', 'name', 'code'] },
        { 
          model: POItem, 
          as: 'orderItems',
          include: [{ model: Item, as: 'item', attributes: ['id', 'name', 'sku'] }]
        }
      ],
      order: [['created_at', 'DESC']]
    });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await PurchaseOrder.findByPk(req.params.id, {
      include: [
        { model: Supplier, as: 'supplier' },
        { 
          model: POItem, 
          as: 'orderItems',
          include: [{ model: Item, as: 'item' }]
        }
      ]
    });

    if (!order) {
      return res.status(404).json({ message: 'Purchase Order not found' });
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const createOrder = async (req, res) => {
  const { supplierId, items } = req.body; // items = [{ itemId, quantity }]
  
  try {
    const supplier = await Supplier.findByPk(supplierId);
    if (!supplier) {
      return res.status(404).json({ message: 'Supplier not found' });
    }

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const poNumber = `PO-${dateStr}-${rand}`;

    // 1. Create Purchase Order shell
    const newOrder = await PurchaseOrder.create({
      poNumber,
      supplierId,
      status: 'Draft',
      totalAmount: 0.00
    });

    let totalAmount = 0.00;

    // 2. Add line items
    for (const itemInput of items) {
      const item = await Item.findByPk(itemInput.itemId);
      if (!item) {
        throw new Error(`Item with ID ${itemInput.itemId} not found`);
      }

      const cost = parseFloat((itemInput.quantity * item.purchasePrice).toFixed(2));
      totalAmount += cost;

      await POItem.create({
        purchaseOrderId: newOrder.id,
        itemId: item.id,
        quantity: itemInput.quantity,
        unitPrice: item.purchasePrice
      });
    }

    // 3. Update total amount
    newOrder.totalAmount = parseFloat(totalAmount.toFixed(2));
    await newOrder.save();

    await AuditLogModel.create({
      actor: 'USER_ADMIN',
      action: 'PO_DRAFT_CREATED',
      details: { poNumber, supplier: supplier.name, total_amount: newOrder.totalAmount }
    });

    res.status(201).json(newOrder);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const approveOrder = async (req, res) => {
  try {
    const order = await PurchaseOrder.findByPk(req.params.id, {
      include: [{ model: Supplier, as: 'supplier' }]
    });

    if (!order) {
      return res.status(404).json({ message: 'Purchase Order not found' });
    }

    if (order.status !== 'Draft') {
      return res.status(400).json({ message: `Cannot approve order in ${order.status} status` });
    }

    order.status = 'Approved';
    await order.save();

    await AuditLogModel.create({
      actor: 'USER_ADMIN',
      action: 'PO_APPROVED',
      details: { poNumber: order.poNumber, total_amount: order.totalAmount }
    });

    res.json(order);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const sendOrder = async (req, res) => {
  try {
    const order = await PurchaseOrder.findByPk(req.params.id, {
      include: [{ model: Supplier, as: 'supplier' }]
    });

    if (!order) {
      return res.status(404).json({ message: 'Purchase Order not found' });
    }

    if (order.status !== 'Approved') {
      return res.status(400).json({ message: `Cannot send order in ${order.status} status` });
    }

    order.status = 'Sent';
    
    // Deduct from simulator cash balance as committed capital
    simulationEngine.stats.cashBalance = parseFloat((simulationEngine.stats.cashBalance - parseFloat(order.totalAmount)).toFixed(2));
    
    // Set lead time delivery date (3-6 days, delayed if supplier is disrupted)
    const baseLead = Math.floor(Math.random() * 4) + 3;
    const leadTime = simulationEngine.disruptedSuppliers.has(order.supplierId) ? baseLead * 2 : baseLead;
    
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + leadTime);
    order.deliveryDate = deliveryDate;
    
    await order.save();

    await AuditLogModel.create({
      actor: 'USER_ADMIN',
      action: 'PO_SENT',
      details: { poNumber: order.poNumber, lead_time_days: leadTime, delivery_date: deliveryDate.toISOString() }
    });

    res.json(order);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const receiveOrder = async (req, res) => {
  try {
    const order = await PurchaseOrder.findByPk(req.params.id, {
      include: [{ model: POItem, as: 'orderItems', include: [{ model: Item, as: 'item' }] }]
    });

    if (!order) {
      return res.status(404).json({ message: 'Purchase Order not found' });
    }

    if (order.status !== 'Sent') {
      return res.status(400).json({ message: `Cannot receive order in ${order.status} status` });
    }

    order.status = 'Received';
    await order.save();

    simulationEngine.stats.totalOrdersReceived++;

    for (const line of order.orderItems) {
      const item = line.item;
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
        referenceId: order.poNumber,
        notes: `Manual warehouse receipt for Purchase Order ${order.poNumber}`,
        performedBy: 'USER_ADMIN'
      });

      await AuditLogModel.create({
        actor: 'USER_ADMIN',
        action: 'PO_ITEMS_RECEIVED',
        details: { poNumber: order.poNumber, sku: item.sku, quantity: line.quantity }
      });
    }

    res.json(order);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
