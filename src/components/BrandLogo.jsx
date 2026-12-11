import React from 'react';
import { BRAND } from '../config/brand.js';
import { useApp } from '../app/AppContext.jsx';

export function ColoverateWord({ uppercase = false, className = '', loveClassName = '' }) {
  const loveStyle = loveClassName ? undefined : { color: '#F6B8CC', fontStyle: 'normal' };
  if (uppercase) {
    return (
      <span className={className}>
        CO<em className={loveClassName || undefined} style={loveStyle}>LOVE</em>RATE
      </span>
    );
  }
  return (
    <span className={className}>
      Co<em className={loveClassName || undefined} style={loveStyle}>love</em>rate
    </span>
  );
}

/**
 * Centralized brand logo slot.
 * Renders custom uploaded logo from Studio or official Coloverate icon/wordmark.
 */
export function BrandLogo({ subtitle = null, showWordmark = true, className = '' }) {
  const { brandLogoUrl } = useApp();

  return (
    <span className={`clv-brand ${className}`.trim()}>
      <img
        src={brandLogoUrl || BRAND.defaultLogoUrl}
        alt={`${BRAND.name} Icon`}
        className="clv-brand-img"
      />
      {showWordmark && (
        <span className="clv-brand-text">
          <span className="clv-brand-name">
            Co<span style={{ color: '#E49AB0' }}>love</span>rate
          </span>
          {subtitle && <span className="clv-brand-sub">{subtitle}</span>}
        </span>
      )}
    </span>
  );
}
