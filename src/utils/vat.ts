// VAT utility functions for Quick Safety Accounting
// Saudi Arabia VAT rate: 15%

export const VAT_RATE = 0.15; // 15%

/**
 * Calculate VAT amount from a total (inclusive or exclusive)
 */
export const calculateVAT = (amount: number, isInclusive: boolean = false): number => {
    if (isInclusive) {
        // VAT is already included in amount, extract it
        // Formula: VAT = Amount - (Amount / 1.15)
        return amount - (amount / (1 + VAT_RATE));
    } else {
        // Calculate VAT to be added
        // Formula: VAT = Amount × 0.15
        return amount * VAT_RATE;
    }
};

/**
 * Get amount without VAT from total including VAT
 */
export const getAmountWithoutVAT = (totalWithVAT: number): number => {
    return totalWithVAT / (1 + VAT_RATE);
};

/**
 * Get total amount including VAT
 */
export const getAmountWithVAT = (amountWithoutVAT: number): number => {
    return amountWithoutVAT * (1 + VAT_RATE);
};

/**
 * Format VAT display
 */
export const formatVATDisplay = (amount: number, includeVAT: boolean): {
    baseAmount: number;
    vatAmount: number;
    totalAmount: number;
} => {
    if (includeVAT) {
        const baseAmount = getAmountWithoutVAT(amount);
        const vatAmount = calculateVAT(amount, true);
        return {
            baseAmount,
            vatAmount,
            totalAmount: amount
        };
    } else {
        return {
            baseAmount: amount,
            vatAmount: 0,
            totalAmount: amount
        };
    }
};

/**
 * Calculate project VAT totals
 */
export const calculateProjectVAT = (budget: number, includeVAT: boolean): {
    budget: number;
    vatAmount: number;
    totalBudget: number;
} => {
    if (includeVAT) {
        const vatAmount = calculateVAT(budget, false);
        return {
            budget,
            vatAmount,
            totalBudget: budget + vatAmount
        };
    } else {
        return {
            budget,
            vatAmount: 0,
            totalBudget: budget
        };
    }
};

