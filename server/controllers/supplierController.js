import { Supplier, Item } from '../models/index.js';
import { AuditLogModel } from '../config/db.js';

export const getAllSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.findAll({
      order: [['created_at', 'DESC']]
    });
    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getSupplierById = async (req, res) => {
  try {
    const supplier = await Supplier.findByPk(req.params.id, {
      include: [{ model: Item, as: 'items' }]
    });

    if (!supplier) {
      return res.status(404).json({ message: 'Supplier not found' });
    }
    res.json(supplier);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const createSupplier = async (req, res) => {
  const { code, name, contactName, email, phone, address, status, rating } = req.body;
  try {
    const newSupplier = await Supplier.create({
      code, name, contactName, email, phone, address,
      status: status || 'Active',
      rating: rating || 5.0
    });

    await AuditLogModel.create({
      actor: 'USER_ADMIN',
      action: 'SUPPLIER_ONBOARDED',
      details: { code, name, contact_email: email }
    });

    res.status(201).json(newSupplier);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByPk(req.params.id);
    if (!supplier) {
      return res.status(404).json({ message: 'Supplier not found' });
    }

    const { name, contactName, email, phone, address, status, rating } = req.body;

    await supplier.update({
      name, contactName, email, phone, address, status, rating
    });

    await AuditLogModel.create({
      actor: 'USER_ADMIN',
      action: 'SUPPLIER_UPDATED',
      details: { code: supplier.code, name: supplier.name, contact_email: email }
    });

    res.json(supplier);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByPk(req.params.id);
    if (!supplier) {
      return res.status(404).json({ message: 'Supplier not found' });
    }

    const { code, name } = supplier;
    await supplier.destroy();

    await AuditLogModel.create({
      actor: 'USER_ADMIN',
      action: 'SUPPLIER_DELETED',
      details: { code, name, message: 'Supplier registry removed from ERP.' }
    });

    res.json({ message: 'Supplier deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
