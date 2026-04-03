const { DataTypes } = require('sequelize');
const { sequelize } = require('./index');

const PettyCash = sequelize.define('PettyCash', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true,
    allowNull: false
  },
  description: {
    type: DataTypes.STRING,
    allowNull: false
  },
  date: {
    type: DataTypes.STRING,
    allowNull: false
  },
  amount: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  projectId: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'project_id'
  },
  issuedTo: {
    type: DataTypes.ENUM('staff', 'general'),
    allowNull: true,
    field: 'issued_to'
  },
  staffId: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'staff_id'
  },
  staffName: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'staff_name'
  },
  linkedToPurchase: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: false,
    field: 'linked_to_purchase'
  },
  purchaseId: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'purchase_id'
  },
  requiresInvoice: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: false,
    field: 'requires_invoice'
  },
  invoiceAttachment: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'invoice_attachment'
  },
  isOutstanding: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: false,
    field: 'is_outstanding'
  },
  outstandingAmount: {
    type: DataTypes.FLOAT,
    allowNull: true,
    field: 'outstanding_amount'
  },
  allocationType: {
    type: DataTypes.ENUM('company-expense', 'project', 'amc'),
    allowNull: true,
    field: 'allocation_type'
  },
  allocatedToId: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'allocated_to_id'
  },
  includeVAT: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: false,
    field: 'include_vat'
  },
  vatAmount: {
    type: DataTypes.FLOAT,
    allowNull: true,
    field: 'vat_amount'
  }
}, {
  tableName: 'petty_cash',
  timestamps: true
});

module.exports = PettyCash;