import sequelize from '../config/db.js';
import Supplier from './Supplier.js';
import Item from './Item.js';
import PurchaseOrder from './PurchaseOrder.js';
import POItem from './POItem.js';
import Transaction from './Transaction.js';

// Establishing Associations

// Supplier <-> Item (One-to-Many)
Supplier.hasMany(Item, { foreignKey: 'supplier_id', as: 'items' });
Item.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });

// Supplier <-> PurchaseOrder (One-to-Many)
Supplier.hasMany(PurchaseOrder, { foreignKey: 'supplier_id', as: 'purchaseOrders' });
PurchaseOrder.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });

// PurchaseOrder <-> POItem (One-to-Many)
PurchaseOrder.hasMany(POItem, { foreignKey: 'purchase_order_id', as: 'orderItems', onDelete: 'CASCADE' });
POItem.belongsTo(PurchaseOrder, { foreignKey: 'purchase_order_id', as: 'purchaseOrder' });

// Item <-> POItem (One-to-Many)
Item.hasMany(POItem, { foreignKey: 'item_id', as: 'poItems' });
POItem.belongsTo(Item, { foreignKey: 'item_id', as: 'item' });

// Item <-> Transaction (One-to-Many)
Item.hasMany(Transaction, { foreignKey: 'item_id', as: 'transactions', onDelete: 'CASCADE' });
Transaction.belongsTo(Item, { foreignKey: 'item_id', as: 'item' });

export {
  sequelize,
  Supplier,
  Item,
  PurchaseOrder,
  POItem,
  Transaction
};
