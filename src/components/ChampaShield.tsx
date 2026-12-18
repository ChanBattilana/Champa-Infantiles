import React from 'react';

interface ChampaShieldProps {
  className?: string;
}

export const ChampaShield: React.FC<ChampaShieldProps> = ({ className = 'w-9 h-10' }) => {
  return (
    <img
      src="/logo-champa.png"
      alt="Escudo Club Champagnat"
      className={`object-contain rounded-sm ${className}`}
    />
  );
};
