require('dotenv').config();
const mongoose = require('mongoose');
const { Admin, KPI } = require('../models');

// Default KPIs to preload
const defaultKPIs = [
    // DELIVERY & EXECUTION
    {
        name: 'AI Agent Delivery Rate',
        description: 'Percentage of AI agents delivered on time and meeting specifications',
        category: 'delivery',
        measurementType: 'percentage',
        target: { value: 95, operator: 'gte', maxValue: 100 },
        weight: 15,
        frequency: 'daily',
        displayConfig: { icon: 'rocket', color: '#10B981', unit: '%' },
        isSystemDefault: true,
        order: 1
    },
    {
        name: 'Feature Completion Rate',
        description: 'Percentage of planned features completed within the sprint/period',
        category: 'delivery',
        measurementType: 'percentage',
        target: { value: 100, operator: 'gte', maxValue: 100 },
        weight: 12,
        frequency: 'weekly',
        displayConfig: { icon: 'check-square', color: '#10B981', unit: '%' },
        isSystemDefault: true,
        order: 2
    },
    {
        name: 'Documentation Completion',
        description: 'Percentage of required documentation completed and up-to-date',
        category: 'delivery',
        measurementType: 'percentage',
        target: { value: 100, operator: 'gte', maxValue: 100 },
        weight: 8,
        frequency: 'weekly',
        displayConfig: { icon: 'file-text', color: '#10B981', unit: '%' },
        isSystemDefault: true,
        order: 3
    },

    // QUALITY & ACCURACY
    {
        name: 'Agent Accuracy',
        description: 'Accuracy rate of AI agent outputs and responses',
        category: 'quality',
        measurementType: 'percentage',
        target: { value: 90, operator: 'gte', maxValue: 100 },
        weight: 15,
        frequency: 'daily',
        displayConfig: { icon: 'target', color: '#8B5CF6', unit: '%' },
        isSystemDefault: true,
        order: 4
    },
    {
        name: 'Response Quality',
        description: 'Quality rating of responses on a 1-5 scale',
        category: 'quality',
        measurementType: 'rating',
        target: { value: 4.5, operator: 'gte', ratingScale: { min: 1, max: 5 } },
        weight: 12,
        frequency: 'daily',
        displayConfig: { icon: 'star', color: '#8B5CF6', unit: '/5' },
        isSystemDefault: true,
        order: 5
    },
    {
        name: 'Hallucination Rate',
        description: 'Percentage of responses containing hallucinations or incorrect information',
        category: 'quality',
        measurementType: 'percentage',
        target: { value: 5, operator: 'lte', maxValue: 100 },
        weight: 10,
        frequency: 'daily',
        displayConfig: { icon: 'alert-circle', color: '#8B5CF6', unit: '%' },
        isSystemDefault: true,
        order: 6
    },
    {
        name: 'Code Review Acceptance',
        description: 'Percentage of code reviews passed on first submission',
        category: 'quality',
        measurementType: 'percentage',
        target: { value: 95, operator: 'gte', maxValue: 100 },
        weight: 10,
        frequency: 'weekly',
        displayConfig: { icon: 'git-pull-request', color: '#8B5CF6', unit: '%' },
        isSystemDefault: true,
        order: 7
    },

    // STABILITY & RELIABILITY
    {
        name: 'Critical Failures per Month',
        description: 'Number of critical system failures or outages',
        category: 'stability',
        measurementType: 'numeric',
        target: { value: 1, operator: 'lte' },
        weight: 12,
        frequency: 'monthly',
        displayConfig: { icon: 'alert-triangle', color: '#3B82F6', unit: ' failures' },
        isSystemDefault: true,
        order: 8
    },
    {
        name: 'System Uptime',
        description: 'Percentage of time systems are operational',
        category: 'stability',
        measurementType: 'percentage',
        target: { value: 99, operator: 'gte', maxValue: 100 },
        weight: 10,
        frequency: 'monthly',
        displayConfig: { icon: 'server', color: '#3B82F6', unit: '%' },
        isSystemDefault: true,
        order: 9
    },
    {
        name: 'Incident Response Time',
        description: 'Average time to respond to incidents (in minutes)',
        category: 'stability',
        measurementType: 'numeric',
        target: { value: 30, operator: 'lte' },
        weight: 8,
        frequency: 'daily',
        displayConfig: { icon: 'clock', color: '#3B82F6', unit: ' min' },
        isSystemDefault: true,
        order: 10
    },

    // EFFICIENCY & OPTIMIZATION
    {
        name: 'Token Usage Optimization',
        description: 'Percentage reduction in token usage compared to baseline',
        category: 'efficiency',
        measurementType: 'percentage',
        target: { value: 20, operator: 'gte', maxValue: 100 },
        weight: 8,
        frequency: 'weekly',
        displayConfig: { icon: 'trending-down', color: '#F59E0B', unit: '%' },
        isSystemDefault: true,
        order: 11
    },
    {
        name: 'Latency Reduction',
        description: 'Percentage improvement in response latency',
        category: 'efficiency',
        measurementType: 'percentage',
        target: { value: 15, operator: 'gte', maxValue: 100 },
        weight: 8,
        frequency: 'weekly',
        displayConfig: { icon: 'zap', color: '#F59E0B', unit: '%' },
        isSystemDefault: true,
        order: 12
    },
    {
        name: 'Bug Resolution Time',
        description: 'Average time to resolve bugs (in hours)',
        category: 'efficiency',
        measurementType: 'numeric',
        target: { value: 48, operator: 'lte' },
        weight: 10,
        frequency: 'weekly',
        displayConfig: { icon: 'bug', color: '#F59E0B', unit: ' hrs' },
        isSystemDefault: true,
        order: 13
    },

    // IMPACT & GROWTH
    {
        name: 'Automation Impact',
        description: 'Percentage reduction in manual work due to automation',
        category: 'impact',
        measurementType: 'percentage',
        target: { value: 30, operator: 'gte', maxValue: 100 },
        weight: 10,
        frequency: 'monthly',
        displayConfig: { icon: 'cpu', color: '#EC4899', unit: '%' },
        isSystemDefault: true,
        order: 14
    },
    {
        name: 'Stakeholder Satisfaction',
        description: 'Satisfaction rating from stakeholders on a 1-5 scale',
        category: 'impact',
        measurementType: 'rating',
        target: { value: 4.5, operator: 'gte', ratingScale: { min: 1, max: 5 } },
        weight: 12,
        frequency: 'weekly',
        displayConfig: { icon: 'smile', color: '#EC4899', unit: '/5' },
        isSystemDefault: true,
        order: 15
    },
    {
        name: 'Knowledge Sharing Sessions',
        description: 'Number of knowledge sharing sessions conducted',
        category: 'impact',
        measurementType: 'numeric',
        target: { value: 2, operator: 'gte' },
        weight: 5,
        frequency: 'monthly',
        displayConfig: { icon: 'users', color: '#EC4899', unit: ' sessions' },
        isSystemDefault: true,
        order: 16
    }
];

const seedDatabase = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Clear existing data (optional - comment out to preserve data)
        console.log('🗑️ Clearing existing data...');
        await Admin.deleteMany({});
        await KPI.deleteMany({ isSystemDefault: true });

        // Create admin user
        console.log('👤 Creating admin user...');
        const admin = await Admin.create({
            email: process.env.ADMIN_EMAIL || 'admin@kpi.system',
            password: process.env.ADMIN_PASSWORD || 'Admin@123456',
            name: 'System Administrator'
        });
        console.log(`   ✅ Admin created: ${admin.email}`);

        // Seed KPIs
        console.log('📊 Seeding default KPIs...');
        const kpis = await KPI.insertMany(defaultKPIs);
        console.log(`   ✅ ${kpis.length} KPIs created`);

        // Print summary
        console.log('\n' + '='.repeat(50));
        console.log('🎉 Database seeded successfully!');
        console.log('='.repeat(50));
        console.log('\n📋 Login Credentials:');
        console.log(`   Email: ${admin.email}`);
        console.log(`   Password: ${process.env.ADMIN_PASSWORD || 'Admin@123456'}`);
        console.log('\n📊 KPIs by Category:');

        const categories = ['delivery', 'quality', 'stability', 'efficiency', 'impact'];
        categories.forEach(cat => {
            const count = kpis.filter(k => k.category === cat).length;
            const info = KPI.getCategoryInfo(cat);
            console.log(`   ${info.label}: ${count} KPIs`);
        });

        console.log('\n');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        process.exit(1);
    }
};

seedDatabase();
