const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Admin = require('../models/Admin');
const Employee = require('../models/Employee');

const path = require('path');
// Load env vars
dotenv.config({ path: path.join(__dirname, '../.env') });

const countUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const admins = await Admin.find({}, 'name email');
        const employees = await Employee.find({}, 'name role admin').populate('admin', 'name');

        console.log('\n--- System Users ---');

        console.log('\nTeam Leads (Admins):');
        admins.forEach((admin, index) => {
            console.log(`${index + 1}. ${admin.name} (${admin.email})`);
        });

        console.log('\nInterns (Employees):');
        employees.forEach((emp, index) => {
            const leadName = emp.admin ? emp.admin.name : 'Unknown Team Lead';
            console.log(`${index + 1}. ${emp.name} - ${emp.role} (Team: ${leadName})`);
        });

        console.log('\n--------------------------');
        console.log(`Total Users: ${admins.length + employees.length}`);
        console.log('--------------------------\n');

        process.exit(0);
    } catch (error) {
        console.error('Error counting users:', error);
        process.exit(1);
    }
};

countUsers();
