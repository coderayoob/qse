import * as React from 'react';
import '../RiyalSymbol.css';

interface FontCurrencyProps {
  amount: number;
  currency?: string;
}

interface RiyalSymbolProps {
  className?: string;
}

export const RiyalSymbol: React.FC<RiyalSymbolProps> = ({ className = '' }) => (
  <span
    className={`saudi-riyal-icon ${className}`.trim()}
    style={{
      fontFamily: 'saudi-riyal, Arial, sans-serif',
      fontWeight: 'normal',
      fontStyle: 'normal',
      display: 'inline-block',
      minWidth: '1em'
    }}
    aria-hidden="true"
  />
);

export const FontCurrency: React.FC<FontCurrencyProps> = ({
  amount,
  currency = 'SAR'
}) => {
  const formattedAmount = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  if (currency === 'SAR') {
    return (
      <span
        style={{
          fontFamily: 'Arial, sans-serif',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px'
        }}
      >
        <RiyalSymbol />
        <span style={{ fontFamily: 'Arial, sans-serif' }}>{formattedAmount}</span>
      </span>
    );
  }

  return (
    <span style={{ fontFamily: 'Arial, sans-serif' }}>
      {currency} {formattedAmount}
    </span>
  );
};
