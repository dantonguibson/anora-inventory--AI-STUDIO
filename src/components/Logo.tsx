import React from 'react';

interface LogoProps {
  className?: string;
  variant?: 'light' | 'dark' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export default function Logo({ className = '', variant = 'dark', size = 'md', showText = true }: LogoProps) {
  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-xl',
    lg: 'text-3xl',
  };

  const colors = {
    dark: 'text-anora-pink',
    light: 'text-white',
    gold: 'text-anora-gold',
  };

  const globeColor = variant === 'gold' ? '#c5a880' : '#eb127a';

  return (
    <div id="anora-logo" className={`flex items-center gap-2 select-none ${className}`}>
      <svg
        className={`shrink-0 transition-all duration-200 ${
          size === 'sm' ? 'w-5 h-5' : size === 'md' ? 'w-8 h-8' : 'w-12 h-12'
        }`}
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Solid brand circular globe background */}
        <circle cx="8" cy="8" r="8" fill={globeColor} />
        
        {/* Precise map overlay of the Americas/continents drawn in white */}
        <path
          d="M2.04 4.326c.325 1.329 2.532 2.54 3.717 3.19.48.263.793.434.743.484-.08.08-.162.158-.242.234-.416.396-.787.749-.758 1.266.035.634.618.824 1.214 1.017.577.188 1.168.38 1.286.983.082.417-.075.988-.22 1.52-.215.782-.406 1.48.22 1.48 1.5-.5 3.75-3 3.75-4.5 0-1.173-.917-1.51-2.286-2.017L9.57 6.75c-.437-.16-.83-.3-.83-.75 0-.427.302-.513.562-.587.35-.1.7-.2 1.171-.62.536-.48.775-.826.775-1.5 0-.616-.554-1.12-1.005-1.534L10.13 1.75c-.045-.041-.09-.082-.132-.12A7 7 0 0 1 13 4.544c-.214.021-.468.03-.75.03-1.525 0-2.767-.328-3.566-.648-.68-.272-1.14-.56-1.14-.838 0-.303.453-.341.85-.375q.315-.027.63-.056C9.1 1.71 8.563 1.636 8 1.636c-.45 0-.887.037-1.314.108.084.288.2.537.352.753.302.428.753.847.753 1.14 0 .303-.453.341-.85.375l-.63.056c-.347.03-.705.06-1 .17-.437.16-.83.3-.83.75 0 .427.302.513.562.587l.13.037c.062.018.12.032.173.048c.01.19-.012.352-.073.484-.11.233-.302.457-.6.7q-.09.076-.184.154c-.167.138-.344.283-.497.443L3.896 6.57c-.16.16-.3.437-.3.83 0 .427.302.513.562.587l.13.037c.063.018.12.032.173.048A4.3 4.3 0 0 1 4 8.5c0-.616-.554-1.12-1.005-1.534-.419-.385-.849-.78-1.005-1.183z"
          fill="white"
        />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-sans font-bold tracking-tight ${sizeClasses[size]} ${colors[variant]}`}
            style={{ letterSpacing: '-0.02em' }}
          >
            Anora
          </span>
          <span
            className={`text-[8px] sm:text-[9px] uppercase font-mono tracking-[0.2em] font-medium ${
              variant === 'light' ? 'text-pink-200/70' : 'text-slate-400'
            }`}
          >
            Inventory
          </span>
        </div>
      )}
    </div>
  );
}
