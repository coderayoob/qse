const { DataTypes } = require('sequelize');
const { sequelize } = require('./index');

const StaffSalary = sequelize.define('StaffSalary', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true,
    allowNull: false
  },
  staffId: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'staff_id',
    references: {
      model: 'staff',
      key: 'id'
    }
  },
  date: {
    type: DataTypes.STRING,
    allowNull: false
  },
  basicSalary: {
    type: DataTypes.FLOAT,
    allowNull: false,
    field: 'basic_salary'
  },
  otherAllowance: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 0,
    field: 'other_allowance'
  },
  absentDays: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'absent_days'
  },
  overtimeHours: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 0,
    field: 'overtime_hours'
  },
  overtimeRate: {
    type: DataTypes.FLOAT,
    allowNull: true,
    field: 'overtime_rate'
  },
  totalAmount: {
    type: DataTypes.FLOAT,
    allowNull: false,
    field: 'total_amount'
  },
  projectId: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'project_id'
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
  outstandingDeduction: {
    type: DataTypes.FLOAT,
    allowNull: true,
    defaultValue: 0,
    field: 'outstanding_deduction'
  },
  advanceDeduction: {
    type: DataTypes.FLOAT,
    allowNull: true,
    defaultValue: 0,
    field: 'advance_deduction'
  },
  advanceDeductionReason: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'advance_deduction_reason'
  }
}, {
  tableName: 'staff_salaries',
  timestamps: true
});

module.exports = StaffSalary;