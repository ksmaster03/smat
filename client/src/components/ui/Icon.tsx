import type { CSSProperties } from 'react';

interface IconProps {
  name: string;
  size?: number;
  fill?: 0 | 1;
  weight?: 300 | 400 | 500 | 600 | 700;
  className?: string;
  style?: CSSProperties;
}

/** Google Material Symbols Outlined icon component.
 *  Usage: <Icon name="notifications" size={20} fill={0} />
 *  Icon names: https://fonts.google.com/icons
 */
export function Icon({ name, size = 20, fill = 0, weight = 400, className = '', style }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{
        fontSize: size,
        fontVariationSettings: `'FILL' ${fill}, 'wght' ${weight}, 'GRAD' 0, 'opsz' ${size}`,
        ...style,
      }}
    >
      {name}
    </span>
  );
}
