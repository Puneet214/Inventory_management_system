import { Sequelize } from 'sequelize';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { localDocStore } from './jsonDocStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

// Read DB Configuration
const MYSQL_HOST = process.env.MYSQL_HOST || '127.0.0.1';
const MYSQL_PORT = process.env.MYSQL_PORT || '3306';
const MYSQL_USER = process.env.MYSQL_USER || 'root';
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || '';
const MYSQL_DB = process.env.MYSQL_DATABASE || 'erp_inventory_db';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/erp_inventory';

// --- Relational Database Setup (Sequelize) ---
let sequelize;
let dbType = 'sqlite';

console.log('Initializing Database Connections...');

try {
  // Attempt MySQL Connection first
  console.log(`Attempting connection to MySQL Database [${MYSQL_DB}] on ${MYSQL_HOST}:${MYSQL_PORT}...`);
  
  // Note: We create a connection pool that immediately tries to authenticate
  sequelize = new Sequelize(MYSQL_DB, MYSQL_USER, MYSQL_PASSWORD, {
    host: MYSQL_HOST,
    port: MYSQL_PORT,
    dialect: 'mysql',
    logging: false, // Set to true to debug SQL queries
    pool: {
      max: 5,
      min: 0,
      acquire: 3000, // Timeout fast if service is stopped
      idle: 10000
    }
  });

  await sequelize.authenticate();
  dbType = 'mysql';
  console.log('Successfully connected to local MySQL database Server!');
} catch (error) {
  console.warn(`\n[WARNING] MySQL connection failed. Error: ${error.message}`);
  console.log('Falling back to local SQLite engine (zero-config, serverless database)...');
  
  // SQLite Fallback
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, '../../database.sqlite'),
    logging: false
  });
  
  try {
    await sequelize.authenticate();
    dbType = 'sqlite';
    console.log('Successfully initialized local SQLite database engine (F:\\inventoryManagementSystem\\database.sqlite)');
  } catch (sqLiteError) {
    console.error('Failed to initialize local SQLite database:', sqLiteError.message);
    process.exit(1);
  }
}

// --- Document Database Setup (MongoDB / JSON Fallback) ---
let isMongoDBConnected = false;
let mongoConnection = null;

try {
  console.log(`\nAttempting connection to MongoDB at ${MONGO_URI}...`);
  // Connect with short timeout so it fails quickly if local mongod is not active
  mongoose.set('strictQuery', false);
  await mongoose.connect(MONGO_URI, {
    serverSelectionTimeoutMS: 2000 // Timeout after 2 seconds
  });
  isMongoDBConnected = true;
  mongoConnection = mongoose.connection;
  console.log('Successfully connected to MongoDB Server!');
} catch (error) {
  console.warn(`[WARNING] MongoDB connection failed. Error: ${error.message}`);
  console.log('Falling back to local JSON document store (F:\\inventoryManagementSystem\\db\\mongo_fallback\\)...');
}

// --- Unified Document Store Models (Abstraction Layer) ---
// This allows the controllers to operate on NoSQL features without knowing if MongoDB is used or JSON files.

const ItemSpecSchema = new mongoose.Schema({
  sku: { type: String, required: true, unique: true },
  specifications: { type: Map, of: String },
  hazardous_material: { type: Boolean, default: false },
  origin_country: { type: String, default: 'USA' }
}, { timestamps: true });

const AuditLogSchema = new mongoose.Schema({
  actor: { type: String, required: true },
  action: { type: String, required: true },
  details: { type: mongoose.Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now }
});

const MongoItemSpec = isMongoDBConnected ? mongoose.model('ItemSpecification', ItemSpecSchema) : null;
const MongoAuditLog = isMongoDBConnected ? mongoose.model('AuditLog', AuditLogSchema) : null;

export const ItemSpecModel = {
  async findOne({ sku }) {
    if (isMongoDBConnected) {
      return await MongoItemSpec.findOne({ sku }).lean();
    } else {
      return await localDocStore.collection('item_specifications').findOne({ sku });
    }
  },

  async upsert(sku, data) {
    if (isMongoDBConnected) {
      return await MongoItemSpec.findOneAndUpdate(
        { sku },
        { sku, ...data },
        { new: true, upsert: true }
      );
    } else {
      const existing = await localDocStore.collection('item_specifications').findOne({ sku });
      if (existing) {
        return await localDocStore.collection('item_specifications').updateOne({ sku }, data);
      } else {
        return await localDocStore.collection('item_specifications').insertOne({ sku, ...data });
      }
    }
  },

  async deleteMany(query) {
    if (isMongoDBConnected) {
      return await MongoItemSpec.deleteMany(query);
    } else {
      return await localDocStore.collection('item_specifications').deleteMany(query);
    }
  }
};

export const AuditLogModel = {
  async create(logData) {
    const data = {
      timestamp: new Date().toISOString(),
      ...logData
    };
    if (isMongoDBConnected) {
      return await MongoAuditLog.create(data);
    } else {
      return await localDocStore.collection('erp_audit_logs').insertOne(data);
    }
  },

  async findMany(query = {}, limit = 50) {
    if (isMongoDBConnected) {
      return await MongoAuditLog.find(query).sort({ timestamp: -1 }).limit(limit).lean();
    } else {
      const logs = await localDocStore.collection('erp_audit_logs').find(query);
      return logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, limit);
    }
  },

  async deleteMany(query) {
    if (isMongoDBConnected) {
      return await MongoAuditLog.deleteMany(query);
    } else {
      return await localDocStore.collection('erp_audit_logs').deleteMany(query);
    }
  }
};

export { sequelize, dbType, isMongoDBConnected };
export default sequelize;
