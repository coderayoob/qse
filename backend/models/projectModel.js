const { DataTypes } = require('sequelize');
const { sequelize } = require('./index');

const Project = sequelize.define('Project', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  clientId: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'client_id'
  },
  startDate: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'start_date'
  },
  endDate: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'end_date'
  },
  budget: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  totalReceived: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 0,
    field: 'total_received'
  },
  status: {
    type: DataTypes.ENUM('planning', 'active', 'completed', 'on-hold'),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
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
  tableName: 'projects',
  timestamps: true
});

module.exports = Project;