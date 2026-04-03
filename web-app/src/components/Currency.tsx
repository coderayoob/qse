import * as React from 'react';
import '../RiyalSymbol.css'; // Import the CSS file for the Saudi Riyal font

interface FontCurrencyProps {
  amount: number;
  currency?: string;
}

export const FontCurrency: React.FC<FontCurrencyProps> = ({ 
  amount, 
  currency = 'SAR' 
}) => {
  // Format the amount with commas and fixed decimal places
  const formattedAmount = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  // Use a more reliable approach for displaying currency
  // This ensures all characters including zeros are visible
  if (currency === 'SAR') {
    return (
      <span style={{ 
        fontFamily: 'Arial, sans-serif',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}>
        <span 
          className="saudi-riyal-icon"
          style={{ 
            fontFamily: 'saudi-riyal, Arial, sans-serif',
            fontWeight: 'normal',
            fontStyle: 'normal'
          }}
        ></span>
        <span style={{ fontFamily: 'Arial, sans-serif' }}>
          {formattedAmount}
        </span>
      </span>
    );
  }

  return (
    <span style={{ fontFamily: 'Arial, sans-serif' }}>
      {currency} {formattedAmount}
    </span>
  );
};