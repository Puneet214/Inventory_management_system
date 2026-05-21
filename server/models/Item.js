import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Item = sequelize.define('Item', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  sku: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT
  },
  category: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  purchasePrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'purchase_price'
  },
  sellingPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'selling_price'
  },
  currentStock: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'current_stock',
    validate: {
      min: 0
    }
  },
  minStockLevel: {
    type: DataTypes.INTEGER,
    defaultValue: 10,
    field: 'min_stock_level',
    validate: {
      min: 0
    }
  },
  maxStockLevel: {
    type: DataTypes.INTEGER,
    defaultValue: 100,
    field: 'max_stock_level',
    validate: {
      min: 0
    }
  },
  status: {
    type: DataTypes.ENUM('Active', 'Out of Stock', 'Discontinued'),
    defaultValue: 'Active'
  },
  supplierId: {
    type: DataTypes.UUID,
    allowNull: true,
    field: 'supplier_id'
  }
}, {
  tableName: 'items',
  timestamps: true,
  underscored: true
});

export default Item;
