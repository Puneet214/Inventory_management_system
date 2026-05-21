import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const PurchaseOrder = sequelize.define('PurchaseOrder', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  poNumber: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true,
    field: 'po_number'
  },
  supplierId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'supplier_id'
  },
  status: {
    type: DataTypes.ENUM('Draft', 'Approved', 'Sent', 'Received', 'Cancelled'),
    defaultValue: 'Draft'
  },
  orderDate: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'order_date'
  },
  deliveryDate: {
    type: DataTypes.DATE,
    field: 'delivery_date'
  },
  totalAmount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0.00,
    field: 'total_amount'
  }
}, {
  tableName: 'purchase_orders',
  timestamps: true,
  underscored: true
});

export default PurchaseOrder;
