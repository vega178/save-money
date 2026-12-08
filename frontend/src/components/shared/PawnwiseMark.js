import React, { useId } from 'react';
import PropTypes from 'prop-types';

// Pawnwise mark: a pawn whose head is a gold coin, standing on board squares.
// useId keeps the clip-path id unique when several marks share a page.
const PawnwiseMark = ({ size = 40 }) => {
  const clipId = `pawnwise-tile-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label="Pawnwise">
      <defs>
        <clipPath id={clipId}>
          <rect width="64" height="64" rx="16" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="64" height="64" fill="#0E2F2A" />
        <rect y="56" width="64" height="8" fill="#174A3E" />
        <rect y="56" width="16" height="8" fill="#2A6E5C" />
        <rect x="32" y="56" width="16" height="8" fill="#2A6E5C" />
      </g>
      <circle cx="32" cy="17" r="9" fill="#F2B632" />
      <circle
        cx="32"
        cy="17"
        r="5.5"
        fill="none"
        stroke="#0E2F2A"
        strokeWidth="1.6"
        opacity=".55"
      />
      <rect x="22" y="27" width="20" height="4" rx="2" fill="#F7F2E6" />
      <path d="M26.5 31H37.5C37.5 38 40.5 43 44 47H20C23.5 43 26.5 38 26.5 31Z" fill="#F7F2E6" />
      <rect x="17" y="47" width="30" height="7" rx="3.5" fill="#F7F2E6" />
    </svg>
  );
};

PawnwiseMark.propTypes = { size: PropTypes.number };

export default PawnwiseMark;
