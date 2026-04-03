import React from 'react';

interface ReportsProps {
  isDarkMode: boolean;
}

const Reports: React.FC<ReportsProps> = ({ isDarkMode }) => {
  return (
    <div className={`p-6 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
      <h1 className="text-2xl font-bold mb-4">Reports</h1>
      <p>Reports section is under development.</p>
    </div>
  );
};

export default Reports;