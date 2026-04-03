import React from 'react';
import { useAppContext } from '../contexts/AppContext';
import CompanyExpenses from './CompanyExpenses';
import CashClearance from '../components/CashClearance';

interface CashManagementProps {
  isDarkMode?: boolean;
}

const CashManagement: React.FC<CashManagementProps> = ({ isDarkMode = false }) => {
  const { 
    pettyCashRecords, 
    setPettyCashRecords,
    cashClearanceRecords, 
    setCashClearanceRecords, 
    staffList
  } = useAppContext();

  return (
    <div className="space-y-8">
      <div>
        <CompanyExpenses
          title="Petty Cash Records"
          data={pettyCashRecords}
          setData={setPettyCashRecords}
          type="pettycash"
          isDarkMode={isDarkMode}
        />
      </div>
      
      <div>
        <CashClearance
          cashClearanceRecords={cashClearanceRecords}
          setCashClearanceRecords={setCashClearanceRecords}
          staffList={staffList}
          isDarkMode={isDarkMode}
        />
      </div>
    </div>
  );
};

export default CashManagement;