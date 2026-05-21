import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const POItem = sequelize.define('POItem', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  purchaseOrderId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'purchase_order_id'
  },
  itemId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'item_id'
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1
    }
  },
  receivedQuantity: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'received_quantity',
    validate: {
      min: 0
    }
  },
  unitPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'unit_price'
  }
}, {
  tableName: 'purchase_order_items',
  timestamps: true,
  underscored: true
});

export default POItem;
