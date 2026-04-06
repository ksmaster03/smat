import { jsx as _jsx } from "react/jsx-runtime";
/** Google Material Symbols Outlined icon component.
 *  Usage: <Icon name="notifications" size={20} fill={0} />
 *  Icon names: https://fonts.google.com/icons
 */
export function Icon({ name, size = 20, fill = 0, weight = 400, className = '', style }) {
    return (_jsx("span", { className: `material-symbols-outlined ${className}`, style: {
            fontSize: size,
            fontVariationSettings: `'FILL' ${fill}, 'wght' ${weight}, 'GRAD' 0, 'opsz' ${size}`,
            ...style,
        }, children: name }));
}
