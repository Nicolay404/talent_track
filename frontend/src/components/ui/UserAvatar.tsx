import React, { useState } from 'react';

interface UserAvatarProps {
  src: string | null | undefined;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  className?: string;
}

const UserAvatar: React.FC<UserAvatarProps> = ({ src, name, size = 'md', className = '' }) => {
  const [hasError, setHasError] = useState(false);

  // Lógica de Iniciales
  const getInitials = (fullName: string) => {
    const parts = fullName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }
    return parts[0].charAt(0).toUpperCase();
  };

  // Lógica de Color basada en el nombre
  const getColorFromName = (str: string) => {
    const colors = [
      'bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 
      'bg-amber-500', 'bg-rose-500', 'bg-cyan-500',
      'bg-orange-500', 'bg-indigo-500'
    ];
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  // Mapeo de tamaños
  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-xl',
  };

  const currentSizeClass = typeof size === 'string' ? sizeClasses[size as keyof typeof sizeClasses] : '';
  const customStyles = typeof size === 'number' ? { width: size, height: size, fontSize: size * 0.4 } : {};

  return (
    <div 
      className={`
        flex-shrink-0 rounded-full flex items-center justify-center overflow-hidden font-bold text-white shadow-inner
        ${currentSizeClass} ${!src || hasError ? getColorFromName(name) : 'bg-slate-100'}
        ${className}
      `}
      style={customStyles}
    >
      {src && !hasError ? (
        <img 
          src={src} 
          alt={name} 
          className="w-full h-full object-cover"
          onError={() => setHasError(true)}
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
};

export default UserAvatar;
