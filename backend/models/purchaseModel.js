const { DataTypes } = require('sequelize');
const { sequelize } = require('./index');

const Purchase = sequelize.define('Purchase', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true,
    allowNull: false
  },
  projectId: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'project_id',
    references: {
      model: 'projects',
      key: 'id'
    }
  },
  itemName: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'item_name'
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  unitPrice: {
    type: DataTypes.FLOAT,
    allowNull: false,
    field: 'unit_price'
  },
  totalPrice: {
    type: DataTypes.FLOAT,
    allowNull: false,
    field: 'total_price'
  },
  supplier: {
    type: DataTypes.STRING,
    allowNull: false
  },
  orderDate: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'order_date'
  },
  deliveryDate: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'delivery_date'
  },
  status: {
    type: DataTypes.ENUM('ordered', 'delivered', 'cancelled'),
    allowNull: false,
    defaultValue: 'ordered'
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  date: {
    type: DataTypes.STRING,
    allowNull: false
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
  },
  allocatedBy: {
    type: DataTypes.ENUM('project', 'pettycash'),
    allowNull: true,
    field: 'allocated_by'
  },
  pettyCashStaffId: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'petty_cash_staff_id'
  },
  invoiceNumber: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'invoice_number'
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
  }
}, {
  tableName: 'purchases',
  timestamps: true
});

module.exports = Purchase;