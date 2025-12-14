import React from 'react';

interface LogoProps {
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ className = "w-8 h-8" }) => {
  return (
    <svg 
      className={className}
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* 
        REEMPLAZA ESTE CONTENIDO CON EL CÓDIGO DE TU SVG
        Copia todo lo que está dentro del tag <svg> de tu archivo .svg
      */}
      <rect width="100" height="100" rx="20" fill="currentColor" className="text-brand-600"/>
      <text 
        x="50" 
        y="65" 
        fontSize="60" 
        fontWeight="bold" 
        textAnchor="middle" 
        fill="white"
      >
        T
      </text>
    </svg>
  );
};

export default Logo;
