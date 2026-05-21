import { sequelize, Supplier, Item, Transaction } from '../models/index.js';
import { ItemSpecModel, AuditLogModel } from './db.js';

export async function seedDatabase() {
  try {
    console.log('Synchronizing database models...');
    // Sync relational models
    await sequelize.sync({ force: false }); // Use force: false to preserve data if restarts occur, but let's seed if empty
    
    // Check if suppliers already exist
    const count = await Supplier.count();
    if (count > 0) {
      console.log('Database already has data. Skipping seed phase.');
      return;
    }

    console.log('Seeding initial ERP data...');

    // 1. Seed Suppliers
    const suppliers = await Supplier.bulkCreate([
      {
        code: 'SUP-001',
        name: 'Apex Semiconductor Corp',
        contactName: 'Sarah Jenkins',
        email: 'sjenkins@apexsemi.com',
        phone: '1-800-555-0192',
        address: '100 Silicon Valley Blvd, San Jose, CA',
        status: 'Active',
        rating: 4.8
      },
      {
        code: 'SUP-002',
        name: 'Vanguard Textiles Group',
        contactName: 'Marcus Vance',
        email: 'mvance@vanguardtextiles.com',
        phone: '1-888-555-0248',
        address: '450 Cottonwood Rd, Charlotte, NC',
        status: 'Active',
        rating: 4.2
      },
      {
        code: 'SUP-003',
        name: 'Horizon Tech Distribution',
        contactName: 'David Lee',
        email: 'd.lee@horizontech.com',
        phone: '1-877-555-0372',
        address: '89 Commercial Way, Seattle, WA',
        status: 'Active',
        rating: 4.5
      }
    ]);

    const apex = suppliers[0];
    const vanguard = suppliers[1];
    const horizon = suppliers[2];

    console.log('Suppliers seeded successfully.');

    // 2. Seed Items and NoSQL Specs
    const itemsData = [
      // APEX ELECTRONICS
      {
        sku: 'SKU-EL-1001',
        name: 'Quantum X-100 Smart Watch',
        description: 'Next-gen fitness smartwatch with blood-oxygen sensors and dynamic refresh display.',
        category: 'Electronics',
        purchasePrice: 45.00,
        sellingPrice: 129.99,
        currentStock: 45,
        minStockLevel: 20,
        maxStockLevel: 150,
        supplierId: apex.id,
        specs: {
          display: '1.43" AMOLED Active Display',
          battery_life: '14 Days Standard',
          sensors: 'ECG, PPG, SpO2, Accelerometer',
          waterproof_rating: 'IP68 Certified',
          compatibility: 'iOS & Android'
        }
      },
      {
        sku: 'SKU-EL-1002',
        name: 'AcousticPulse ANC Headphones',
        description: 'Wireless over-ear headphones with active noise cancellation and high-res audio drivers.',
        category: 'Electronics',
        purchasePrice: 65.00,
        sellingPrice: 199.99,
        currentStock: 12,
        minStockLevel: 15, // TRIGGERS MRP (Stock is 12, min is 15!)
        maxStockLevel: 80,
        supplierId: apex.id,
        specs: {
          noise_cancellation: 'Active Hybrid ANC up to 40dB',
          driver_size: '40mm Titanium Dome',
          battery_life: '50 Hours ANC Off',
          bluetooth_version: 'v5.3 Low Latency'
        }
      },
      // VANGUARD APPAREL
      {
        sku: 'SKU-AP-2001',
        name: 'AeroWave Breathable Running Tee',
        description: 'Ultra-light sweat-wicking running tee optimized for high temperature workouts.',
        category: 'Retail Apparel',
        purchasePrice: 8.50,
        sellingPrice: 28.00,
        currentStock: 110,
        minStockLevel: 30,
        maxStockLevel: 300,
        supplierId: vanguard.id,
        specs: {
          material: '92% Recycled Polyester, 8% Elastane',
          fabric_weight: '110 GSM',
          fit: 'Athletic Fitted',
          UV_protection: 'UPF 50+'
        }
      },
      {
        sku: 'SKU-AP-2002',
        name: 'Nomad Ripstop Explorer Backpack',
        description: 'Water-resistant travel pack with expandable compartments and modular gear loops.',
        category: 'Retail Apparel',
        purchasePrice: 22.00,
        sellingPrice: 75.00,
        currentStock: 8,
        minStockLevel: 10, // TRIGGERS MRP (Stock is 8, min is 10)
        maxStockLevel: 50,
        supplierId: vanguard.id,
        specs: {
          material: '1000D Cordura Nylon Ripstop',
          capacity: '32L Expandable to 40L',
          laptop_sleeve: 'Fits up to 16" MacBook Pro',
          weight: '1.2 kg'
        }
      },
      // HORIZON IT HARDWARE
      {
        sku: 'SKU-HW-3001',
        name: 'Veloce 2TB Gen4 NVMe SSD',
        description: 'Extreme-speed M.2 solid state drive featuring smart cache thermal dissipation shields.',
        category: 'IT Hardware',
        purchasePrice: 70.00,
        sellingPrice: 149.99,
        currentStock: 60,
        minStockLevel: 25,
        maxStockLevel: 200,
        supplierId: horizon.id,
        specs: {
          read_speed: 'Up to 7400 MB/s',
          write_speed: 'Up to 6800 MB/s',
          interface: 'PCIe Gen4 x4, NVMe 1.4',
          tbw_rating: '1200 TBW',
          form_factor: 'M.2 2280'
        }
      },
      {
        sku: 'SKU-HW-3002',
        name: 'Horizon 27" QHD Gaming Monitor',
        description: 'IPS panel with 180Hz refresh rate, 1ms response, and full sRGB color accuracy.',
        category: 'IT Hardware',
        purchasePrice: 110.00,
        sellingPrice: 249.99,
        currentStock: 4,
        minStockLevel: 8, // TRIGGERS MRP (Stock is 4, min is 8)
        maxStockLevel: 40,
        supplierId: horizon.id,
        specs: {
          resolution: '2560 x 1440 QHD',
          refresh_rate: '180 Hz',
          panel_type: 'Fast IPS',
          response_time: '1ms GtG',
          brightness: '400 nits VESA HDR400'
        }
      }
    ];

    for (const itemData of itemsData) {
      const { specs, ...relationalData } = itemData;
      
      // A. Create Relational Item
      const createdItem = await Item.create(relationalData);

      // B. Create NoSQL Item Specs linked by SKU
      await ItemSpecModel.upsert(createdItem.sku, {
        specifications: specs,
        hazardous_material: createdItem.category === 'Electronics' || createdItem.category === 'IT Hardware' ? Math.random() > 0.8 : false,
        origin_country: createdItem.category === 'Retail Apparel' ? 'Vietnam' : 'Taiwan'
      });

      // C. Log Initial stock transaction
      await Transaction.create({
        itemId: createdItem.id,
        transactionType: 'ADJUSTMENT',
        quantity: createdItem.currentStock,
        notes: 'Initial ERP warehouse balance onboarding',
        performedBy: 'SYSTEM_SEED'
      });
    }

    console.log('Items, specs, and initial transactions seeded successfully.');

    // 3. Create initial logs
    await AuditLogModel.create({
      actor: 'SYSTEM_SEED',
      action: 'ERP_SYSTEM_INITIALIZED',
      details: {
        message: 'Successfully initialized relational tables and flexible NoSQL document storage engines.',
        suppliers_loaded: suppliers.length,
        items_loaded: itemsData.length,
        timestamp: new Date().toISOString()
      }
    });

    console.log('System audit logs seeded successfully.');
    console.log('ERP Database Seed Completed Successfully!\n');

  } catch (error) {
    console.error('Error during database seed phase:', error.message);
  }
}
