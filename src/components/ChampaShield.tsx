import React from 'react';

interface ChampaShieldProps {
  className?: string;
}

export const ChampaShield: React.FC<ChampaShieldProps> = ({ className = 'w-9 h-10' }) => {
  return (
    <svg
      viewBox="0 0 100 116"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Escudo Club Champagnat"
    >
      <defs>
        <clipPath id="champa-shield-clip">
          <path d="M8 8 H92 V62 C92 88 50 108 50 108 C50 108 8 88 8 62 Z" />
        </clipPath>
      </defs>

      {/* Base white + diagonal navy split */}
      <g clipPath="url(#champa-shield-clip)">
        <rect x="0" y="0" width="100" height="116" fill="#ffffff" />
        <polygon points="0,0 100,0 0,116" fill="#08244b" />
      </g>

      {/* Gold institutional border */}
      <path
        d="M8 8 H92 V62 C92 88 50 108 50 108 C50 108 8 88 8 62 Z"
        stroke="#f4ad18"
        strokeWidth="6"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Central gold monogram */}
      <circle cx="50" cy="54" r="20" fill="#08244b" stroke="#f4ad18" strokeWidth="2.5" />
      <text
        x="50"
        y="61"
        textAnchor="middle"
        fill="#f4ad18"
        fontSize="20"
        fontWeight="800"
        fontFamily="Georgia, serif"
        letterSpacing="-1"
      >
        CC
      </text>
    </svg>
  );
};
