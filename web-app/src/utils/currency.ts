/**
 * Format a number as a currency string with commas and fixed decimal places
 * @param value The number to format
 * @returns Formatted currency string (e.g., "1,234.56")
 */
export const formatCurrency = (value: number): string => {
  if (value === null || value === undefined) return '0.00';
  
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

/**
 * Parse a formatted currency string back to a number
 * @param value The formatted currency string (e.g., "1,234.56")
 * @returns The parsed number value
 */
export const parseCurrency = (value: string): number => {
  if (!value) return 0;
  
  // Remove commas and parse as float
  const cleanedValue = value.replace(/,/g, '');
  const parsed = parseFloat(cleanedValue);
  
  return isNaN(parsed) ? 0 : parsed;
};