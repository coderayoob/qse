const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/projects', require('./routes/projectRoutes'));
app.use('/api/vendors', require('./routes/vendorRoutes'));
app.use('/api/subcontractors', require('./routes/subcontractorRoutes'));
app.use('/api/labour-payments', require('./routes/labourPaymentRoutes'));
app.use('/api/purchases', require('./routes/purchaseRoutes'));
app.use('/api/staff', require('./routes/staffRoutes'));
app.use('/api/staff-salaries', require('./routes/staffSalaryRoutes'));
app.use('/api/petty-cash', require('./routes/pettyCashRoutes'));
app.use('/api/company-expenses', require('./routes/companyExpenseRoutes'));
app.use('/api/amc-contracts', require('./routes/amcContractRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/cash-clearance', require('./routes/cashClearanceRoutes'));

// Root route
app.get('/', (req, res) => {
  res.json({ message: 'WCC Backend API is running!' });
});

// Sync database and start server
sequelize.sync({ alter: true })
  .then(() => {
    console.log('Database synchronized');
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('Database synchronization failed:', err);
  });

module.exports = app;