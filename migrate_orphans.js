const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load env vars
dotenv.config({ path: './server/.env' });

const Admin = require('./server/models/Admin');
const Employee = require('./server/models/Employee');
const KPI = require('./server/models/KPI');

const migrate = async () => {
    try {
        console.log('Connecting to DB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        // 1. Find the first active admin (System Admin usually)
        const systemAdmin = await Admin.findOne().sort({ createdAt: 1 });

        if (!systemAdmin) {
            console.error('No admin found! Please check your database.');
            process.exit(1);
        }

        console.log(`Found default admin: ${systemAdmin.name} (${systemAdmin._id})`);

        // 2. Migrate Employees
        const orphanedEmployees = await Employee.find({
            $or: [
                { admin: { $exists: false } },
                { admin: null }
            ]
        });

        console.log(`Found ${orphanedEmployees.length} orphaned employees.`);

        if (orphanedEmployees.length > 0) {
            const result = await Employee.updateMany(
                { _id: { $in: orphanedEmployees.map(e => e._id) } },
                { $set: { admin: systemAdmin._id } }
            );
            console.log(`Updated ${result.modifiedCount} employees with default admin.`);
        }

        // 3. Migrate KPIs
        // System default KPIs should remain system default (admin: null, isSystemDefault: true)
        // Others (custom ones created before multi-tenancy) should be assigned to the system admin
        const orphanedKPIs = await KPI.find({
            isSystemDefault: false,
            $or: [
                { admin: { $exists: false } },
                { admin: null }
            ]
        });

        console.log(`Found ${orphanedKPIs.length} orphaned custom KPIs.`);

        if (orphanedKPIs.length > 0) {
            const result = await KPI.updateMany(
                { _id: { $in: orphanedKPIs.map(k => k._id) } },
                { $set: { admin: systemAdmin._id } }
            );
            console.log(`Updated ${result.modifiedCount} KPIs with default admin.`);
        }

        console.log('Migration complete.');
        process.exit(0);

    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
};

migrate();
