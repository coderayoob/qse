const { DataTypes } = require('sequelize');
const { sequelize } = require('./index');

const Staff = sequelize.define('Staff', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true,
    allowNull: false
  },
  staffCode: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'staff_code'
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  role: {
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
  joiningDate: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'joining_date'
  },
  resignationDate: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'resignation_date'
  },
  terminationDate: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'termination_date'
  },
  lastWorkingDate: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'last_working_date'
  },
  status: {
    type: DataTypes.ENUM('active', 'resigned', 'terminated'),
    allowNull: false,
    defaultValue: 'active'
  },
  iqamaNumber: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'iqama_number'
  },
  hasCompanyInsurance: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: false,
    field: 'has_company_insurance'
  },
  insuranceCompany: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'insurance_company'
  },
  insuranceStartDate: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'insurance_start_date'
  },
  insuranceEndDate: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'insurance_end_date'
  }
}, {
  tableName: 'staff',
  timestamps: true
});

module.exports = Staff;