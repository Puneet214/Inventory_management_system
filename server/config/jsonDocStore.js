import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class JSONCollection {
  constructor(collectionName, dbPath) {
    this.name = collectionName;
    this.filePath = path.join(dbPath, `${collectionName}.json`);
  }

  async _load() {
    try {
      const data = await fs.readFile(this.filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      // If file doesn't exist, return empty array
      return [];
    }
  }

  async _save(data) {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  async find(query = {}) {
    const items = await this._load();
    return items.filter(item => {
      for (const key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
  }

  async findOne(query = {}) {
    const items = await this._load();
    return items.find(item => {
      for (const key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    }) || null;
  }

  async insertOne(doc) {
    const items = await this._load();
    const newDoc = {
      _id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...doc
    };
    items.push(newDoc);
    await this._save(items);
    return newDoc;
  }

  async updateOne(query, update) {
    const items = await this._load();
    const idx = items.findIndex(item => {
      for (const key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });

    if (idx === -1) return { matchedCount: 0, modifiedCount: 0 };

    const original = items[idx];
    const updated = {
      ...original,
      ...update,
      updatedAt: new Date().toISOString()
    };
    items[idx] = updated;
    await this._save(items);
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async deleteMany(query = {}) {
    const items = await this._load();
    const remaining = items.filter(item => {
      for (const key in query) {
        if (item[key] === query[key]) return false;
      }
      return true;
    });
    const deletedCount = items.length - remaining.length;
    await this._save(remaining);
    return { deletedCount };
  }
}

export class JSONDocumentStore {
  constructor(dbPath = path.join(__dirname, '../../db/mongo_fallback')) {
    this.dbPath = dbPath;
    this.collections = {};
  }

  collection(name) {
    if (!this.collections[name]) {
      this.collections[name] = new JSONCollection(name, this.dbPath);
    }
    return this.collections[name];
  }
}

export const localDocStore = new JSONDocumentStore();
