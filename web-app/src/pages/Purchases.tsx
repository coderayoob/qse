// Simple Purchases page
import React from 'react';
import styled from 'styled-components';
import { Purchase } from '../types';

const PageContainer = styled.div`
  padding: 2rem;
`;

const PageHeader = styled.h1`
  font-size: 2rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 2rem;
`;

const ContentBox = styled.div`
  background: white;
  border-radius: 0.75rem;
  padding: 2rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e2e8f0;
`;

interface PurchasesProps {
  data: Purchase[];
  onUpdate: (purchases: Purchase[]) => void;
}

const Purchases: React.FC<PurchasesProps> = ({ data, onUpdate }) => {
  return (
    <PageContainer>
      <PageHeader>Purchases</PageHeader>
      <ContentBox>
        <p>Purchase management features will be implemented here.</p>
        <p>Total purchases: {data.length}</p>
      </ContentBox>
    </PageContainer>
  );
};

export default Purchases;