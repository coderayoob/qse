const { DataTypes } = require('sequelize');
const { sequelize } = require('./index');

const Vendor = sequelize.define('Vendor', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING,
    allowNull: true
  },
  company: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false
  },
  type: {
    type: DataTypes.ENUM('subcontractor', 'client', 'supplier'),
    allowNull: false
  },
  specialty: {
    type: DataTypes.STRING,
    allowNull: true
  },
  rate: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    allowNull: false,
    defaultValue: 'active'
  },
  vatNumber: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'vat_number'
  },
  commercialRegistration: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'commercial_registration'
  },
  address: {
    type: DataTypes.STRING,
    allowNull: true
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
  contactPerson: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'contact_person'
  }
}, {
  tableName: 'vendors',
  timestamps: true
});

module.exports = Vendor;