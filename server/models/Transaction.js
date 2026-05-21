import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Transaction = sequelize.define('Transaction', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  itemId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'item_id'
  },
  transactionType: {
    type: DataTypes.ENUM('IN_PO', 'OUT_SALE', 'ADJUSTMENT'),
    allowNull: false,
    field: 'transaction_type'
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  referenceId: {
    type: DataTypes.STRING(100),
    field: 'reference_id'
  },
  notes: {
    type: DataTypes.TEXT
  },
  performedBy: {
    type: DataTypes.STRING(50),
    defaultValue: 'SYSTEM',
    field: 'performed_by'
  },
  timestamp: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'transactions',
  timestamps: false,
  underscored: true
});

export default Transaction;
