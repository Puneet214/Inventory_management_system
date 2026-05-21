# Enterprise ERP Inventory Command Center 🚀

A modern, high-fidelity ERP-style Inventory Management System designed with corporate supply chain modules (SAP/MRP inspired), a real-time business operations simulation engine, and an elegant slate glassmorphism control panel. 

Built using a hybrid database architecture combining relational transactions with flexible NoSQL specifications.

---

## 🌟 Core Feature Highlights

### 1. Hybrid Enterprise Database Architecture (Dual-Mode Adapters)
To provide a premium developer experience, the system implements two database layers, each featuring a **production-ready database connector** paired with a **zero-configuration local fallback**:
* **Relational Database Layer (MySQL)**: Backed by **Sequelize**. On startup, it attempts to connect to your local MySQL server (credentials managed in `server/.env`). If MySQL is stopped or unconfigured, it **gracefully falls back to local SQLite** (`database.sqlite`), creating tables and seeding assets seamlessly.
* **Document Database Layer (MongoDB)**: Backed by **Mongoose**. It attempts to connect to your MongoDB server or Atlas cluster. If unavailable, it **gracefully falls back to a custom local JSON Document database** (located under `db/mongo_fallback/`) that mimics collections.
> **Result**: The application is *100% functional out-of-the-box* without any database provisioning, yet compiles with full enterprise schemas for MySQL and MongoDB!

### 2. Live Supply & Demand Operations Simulator
Instead of a static list of items, this ERP runs a live multi-threaded supply chain simulation directly on the Node.js server:
* **Outbound Sales (Demand)**: Simulates real retail customer demand. Random orders deplete inventory levels, generate SQL sales transactions, and add HSL revenue directly to your cash flow ledger.
* **Material Requirements Planning (MRP)**: The core intelligence of an ERP. If any item's stock dips below its **Safety Minimum level**, the MRP daemon instantly generates a **Draft Purchase Order** for that item's registered Supplier, ordering enough stock to replenish the warehouse back to its **Maximum Capacity**.
* **Shipment Fulfillment (Supply)**: Simulates freight lead times. Registered Purchase Orders are advanced to "Sent" (committing financial reserves) and scheduler deliveries arrive at the warehouse after transit delays (3-6 simulated days), increasing stock and logging SQL receipt entries.

### 3. Interactive Operations Control Panel
Take active control of the supply chain in real-time from the Dashboard:
* **Speed Dial**: Play, Pause, 5x, or 20x simulation speed. (At 20x, watch days fly by as inventory cycles deplete and replenish rapidly!)
* **Demand Category Spikes**: Trigger a sudden market boom for *Electronics*, *Retail Apparel*, or *IT Hardware*. Sales probability quadruples, warehouse stocks plummet into critical states, and watch the MRP auto-order daemon fire bulk reorders to compensate!
* **Supplier Logistics Disruption**: Cause customs delay or logistical breakdowns for specific vendors. Pending POs from that vendor double their transit time, warehouse stock levels turn red as safety safety limits are breached, and cash reserves fluctuate!
* **Manual Lifecycle Approvals**: Step in as the Warehouse Director! Override the automation by manually drafting POs, approving drafts, sending orders, or receiving arrivals at your warehouse docks.

---

## 🛠️ Tech Stack & Monorepo Structure

* **Frontend**: React (Vite), Lucide Icons, Custom SVG Dashboard Telemetry, Glassmorphic Vanilla CSS.
* **Backend**: Node.js, Express, Sequelize (MySQL/SQLite), Mongoose (MongoDB/JSON).

```
f:\inventoryManagementSystem\
├── package.json                 # Unified monorepo manager
├── database.sqlite             # Local SQLite database (auto-generated)
├── db/                          # Document store storage
│   └── mongo_fallback/          # JSON collections (auto-generated NoSQL data)
├── server/
│   ├── index.js                 # Express server & API routes
│   ├── .env                     # Database config settings
│   ├── config/                  # DB connections, seeds, & local fallbacks
│   ├── controllers/             # REST CRUD operations controllers
│   ├── models/                  # Sequelize and Mongoose schemas
│   └── services/                # Live Simulation and MRP engine
└── client/
    ├── src/
    │   ├── App.jsx              # Unified React ERP UI
    │   ├── index.css            # Styling, layout, and visual theme
    │   └── main.jsx             # React bootloader
    └── vite.config.js
```

---

## ⚡ Quick Start Guide (Local Run)

Follow these simple steps to launch the application.

### 1. Fast Automated Installation
Open your terminal in the root folder (`f:\inventoryManagementSystem`) and run:
```bash
npm run install:all
```
This single command installs the required monorepo packages, backend services, and React client modules.

### 2. Boot the Servers
After installation, launch both servers concurrently by running:
```bash
npm run dev
```
This spins up:
* The **Express backend server** on [http://localhost:5000](http://localhost:5000)
* The **Vite React dashboard** on [http://localhost:5173](http://localhost:5173)

Open your browser and navigate to the React client URL [http://localhost:5173](http://localhost:5173) to see the stunning ERP Command Center!

---

## ⚙️ Configurator Guide (Connecting Production Databases)

To transition from the local SQLite/JSON fallbacks to live servers:
1. Open the [server/.env](file:///f:/inventoryManagementSystem/server/.env) configuration file.
2. Update the credentials for your running MySQL server:
   ```env
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=your_mysql_password
   MYSQL_DATABASE=your_erp_db_name
   ```
3. Update the URI for your MongoDB deployment:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/your_erp_nosql_db
   ```
4. Restart the server. The console boot log will automatically switch from SQLite/JSON to **MYSQL** and **MONGODB**!

---

## 🔍 Verification & Demonstration Flows

When showcasing the system, follow these recommended demonstration paths:
1. **The MRP Cycle**: Go to the **Dashboard**, set speed to **1x**, and watch the **Warehouse Telemetry Chart**. Wait for sales to deplete an item (e.g. `AcousticPulse ANC Headphones`) below its red safety dot. Go to the **Procurement Ledger** tab; you will see an automated **Sent** Purchase Order generated instantly for that item, tracking transit lead time!
2. **The Logistics Crisis**: Trigger a **Demand Spike** on *IT Hardware* and simultaneously toggle **Cause delay** on *Horizon Tech Distribution* (their supplier). Watch stocks drop to zero (Stockouts count climbs into critical warnings) as Horizon's POs get delayed in transit. Once normalized, watch the shipments arrive, replenishing stock and restoring operations.
3. **NoSQL vs SQL Specs**: Go to **Items Catalog**, click on any item row. A right panel slides open, displaying its customized specs (NoSQL document). Click **Onboard Material**, add a custom spec dictionary (e.g., `voltage: 220V`), and save. The relational record is committed to SQL, and the dynamic metadata is saved to the NoSQL document instantly.
