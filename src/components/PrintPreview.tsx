import React, { useEffect, useRef } from 'react';

interface PrintPreviewProps {
  content: string;
  title: string;
  onClose: () => void;
  onPrint: () => void;
  isDarkMode?: boolean;
}

const PrintPreview: React.FC<PrintPreviewProps> = ({ 
  content, 
  title, 
  onClose, 
  onPrint,
  isDarkMode = false
}) => {
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    
    if (previewRef.current && content) {
      previewRef.current.innerHTML = content;
      
      // Add some basic styling to ensure proper display
      const style = document.createElement('style');
      style.innerHTML = `
        .print-preview-content {
          font-family: Arial, sans-serif;
          font-size: 14px;
          color: #333;
          line-height: 1.5;
        }
        
        .print-preview-content .text-3xl {
          font-size: 1.875rem;
          line-height: 2.25rem;
        }
        
        .print-preview-content .text-2xl {
          font-size: 1.5rem;
          line-height: 2rem;
        }
        
        .print-preview-content .text-xl {
          font-size: 1.25rem;
          line-height: 1.75rem;
        }
        
        .print-preview-content .font-bold {
          font-weight: 700;
        }
        
        .print-preview-content .rounded-2xl {
          border-radius: 1rem;
        }
        
        .print-preview-content .shadow-xl {
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        }
        
        .print-preview-content .p-6 {
          padding: 1.5rem;
        }
        
        .print-preview-content .grid {
          display: grid;
        }
        
        .print-preview-content .gap-4 {
          gap: 1rem;
        }
        
        .print-preview-content .gap-6 {
          gap: 1.5rem;
        }
        
        .print-preview-content .mb-8 {
          margin-bottom: 2rem;
        }
        
        .print-preview-content .mb-6 {
          margin-bottom: 1.5rem;
        }
        
        .print-preview-content .mb-4 {
          margin-bottom: 1rem;
        }
        
        .print-preview-content .w-full {
          width: 100%;
        }
        
        .print-preview-content .bg-white {
          background-color: #ffffff;
        }
        
        .print-preview-content .text-gray-900 {
          color: #111827;
        }
        
        .print-preview-content .text-gray-600 {
          color: #4b5563;
        }
        
        .print-preview-content table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 1rem;
        }
        
        .print-preview-content table th,
        .print-preview-content table td {
          padding: 0.5rem;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
        }
        
        .print-preview-content table th {
          background-color: #f9fafb;
          font-weight: 600;
        }
      `;
      previewRef.current.appendChild(style);
      
      // Add the print-preview-content class to the root element
      if (previewRef.current.firstElementChild) {
        previewRef.current.firstElementChild.classList.add('print-preview-content');
      }
    }
  }, [content]);

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center ${isDarkMode ? 'bg-gray-900 bg-opacity-75' : 'bg-black bg-opacity-50'}`}>
      <div className={`relative w-full max-w-6xl h-full max-h-[90vh] flex flex-col ${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg shadow-2xl`}>
        {/* Header */}
        <div className={`flex items-center justify-between p-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <h2 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            {title} - Print Preview
          </h2>
          <div className="flex space-x-2">
            <button
              onClick={onPrint}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Print
            </button>
            <button
              onClick={onClose}
              className={`px-4 py-2 rounded-md focus:outline-none focus:ring-2 ${
                isDarkMode 
                  ? 'bg-gray-700 text-white hover:bg-gray-600 focus:ring-gray-500' 
                  : 'bg-gray-200 text-gray-800 hover:bg-gray-300 focus:ring-gray-400'
              }`}
            >
              Close
            </button>
          </div>
        </div>

        {/* Preview Content */}
        <div className="flex-1 overflow-auto p-4">
          <div 
            ref={previewRef}
            className="bg-white p-8 min-h-full"
            style={{ 
              fontFamily: 'Arial, sans-serif',
              fontSize: '14px',
              color: '#333'
            }}
          >
            {/* Content will be injected here */}
          </div>
        </div>

        {/* Footer */}
        <div className={`p-4 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex justify-between items-center">
            <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Page 1 of 1
            </div>
            <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Printed on {new Date().toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrintPreview;