import { Item, Supplier, Transaction } from '../models/index.js';
import { ItemSpecModel, AuditLogModel } from '../config/db.js';

export const getAllItems = async (req, res) => {
  try {
    const items = await Item.findAll({
      include: [{ model: Supplier, as: 'supplier', attributes: ['id', 'name', 'code'] }],
      order: [['created_at', 'DESC']]
    });

    // Merge in NoSQL specs for each item
    const itemsWithSpecs = await Promise.all(items.map(async (item) => {
      const specRecord = await ItemSpecModel.findOne({ sku: item.sku });
      const itemJson = item.toJSON();
      itemJson.specifications = specRecord ? specRecord.specifications : {};
      itemJson.hazardousMaterial = specRecord ? specRecord.hazardous_material : false;
      itemJson.originCountry = specRecord ? specRecord.origin_country : 'Unknown';
      return itemJson;
    }));

    res.json(itemsWithSpecs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getItemById = async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.id, {
      include: [{ model: Supplier, as: 'supplier' }]
    });

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const specRecord = await ItemSpecModel.findOne({ sku: item.sku });
    const itemJson = item.toJSON();
    itemJson.specifications = specRecord ? specRecord.specifications : {};
    itemJson.hazardousMaterial = specRecord ? specRecord.hazardous_material : false;
    itemJson.originCountry = specRecord ? specRecord.origin_country : 'Unknown';

    res.json(itemJson);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const createItem = async (req, res) => {
  const {
    sku, name, description, category, purchasePrice, sellingPrice,
    currentStock, minStockLevel, maxStockLevel, supplierId,
    specifications, hazardousMaterial, originCountry
  } = req.body;

  try {
    // 1. Create relational item
    const newItem = await Item.create({
      sku, name, description, category,
      purchasePrice, sellingPrice,
      currentStock: currentStock || 0,
      minStockLevel: minStockLevel || 10,
      maxStockLevel: maxStockLevel || 100,
      supplierId: supplierId || null,
      status: currentStock > 0 ? 'Active' : 'Out of Stock'
    });

    // 2. Create NoSQL specs
    await ItemSpecModel.upsert(sku, {
      specifications: specifications || {},
      hazardous_material: !!hazardousMaterial,
      origin_country: originCountry || 'USA'
    });

    // 3. Log stock adjustment transaction if starting inventory is > 0
    if (currentStock > 0) {
      await Transaction.create({
        itemId: newItem.id,
        transactionType: 'ADJUSTMENT',
        quantity: currentStock,
        notes: 'Initial stocking on item onboarding',
        performedBy: 'USER_ADMIN'
      });
    }

    // 4. Create Audit Log
    await AuditLogModel.create({
      actor: 'USER_ADMIN',
      action: 'ITEM_CREATED',
      details: { sku, name, category, current_stock: currentStock }
    });

    res.status(201).json(newItem);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const updateItem = async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const oldSku = item.sku;
    const {
      name, description, category, purchasePrice, sellingPrice,
      currentStock, minStockLevel, maxStockLevel, supplierId, status,
      specifications, hazardousMaterial, originCountry
    } = req.body;

    const oldStock = item.currentStock;

    // 1. Update relational fields
    await item.update({
      name, description, category, purchasePrice, sellingPrice,
      currentStock, minStockLevel, maxStockLevel, supplierId,
      status: currentStock > 0 ? (status || 'Active') : 'Out of Stock'
    });

    // 2. Update NoSQL specs
    await ItemSpecModel.upsert(item.sku, {
      specifications: specifications || {},
      hazardous_material: !!hazardousMaterial,
      origin_country: originCountry || 'USA'
    });

    // 3. Create stock adjustment transaction if stock changed manually
    if (currentStock !== undefined && currentStock !== oldStock) {
      const diff = currentStock - oldStock;
      await Transaction.create({
        itemId: item.id,
        transactionType: 'ADJUSTMENT',
        quantity: diff,
        notes: `Manual stock level adjustment by administrator from ${oldStock} to ${currentStock}`,
        performedBy: 'USER_ADMIN'
      });
    }

    // 4. Audit Log
    await AuditLogModel.create({
      actor: 'USER_ADMIN',
      action: 'ITEM_UPDATED',
      details: { sku: item.sku, name: item.name, previous_stock: oldStock, current_stock: item.currentStock }
    });

    res.json(item);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteItem = async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const { sku, name } = item;

    // 1. Delete specs in NoSQL
    await ItemSpecModel.deleteMany({ sku });

    // 2. Delete item in SQL
    await item.destroy();

    // 3. Audit Log
    await AuditLogModel.create({
      actor: 'USER_ADMIN',
      action: 'ITEM_DELETED',
      details: { sku, name, message: `Item and associated specifications deleted from warehouse catalog.` }
    });

    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
