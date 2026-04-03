// components/FinanceConstructionLogo.tsx
import React from 'react';

interface FinanceConstructionLogoProps {
    size?: number;
    className?: string;
}

const FinanceConstructionLogo: React.FC<FinanceConstructionLogoProps> = ({ size = 100, className = "" }) => {
    return (
        <div className={`relative ${className}`}>
            {/* Using Blue Arrow logo with fallbacks */}
            <img 
                src="/images/BA.png" 
                alt="Quick Safety Logo" 
                width={size} 
                height={size}
                className="object-contain"
                onError={(e) => {
                    // Fallback chain: BA.png -> BA Logo bg.png -> blue_arrow_icon_square.png
                    const target = e.target as HTMLImageElement;
                    if (target.src.includes('BA.png')) {
                        target.src = '/images/BA%20Logo%20bg.png';
                    } else if (target.src.includes('BA%20Logo%20bg.png')) {
                        target.src = '/images/blue_arrow_icon_square.png';
                    }
                }}
            />
        </div>
    );
};

export default FinanceConstructionLogo;

