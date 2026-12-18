import type { SVGProps } from 'react';

/**
 * A few line icons in the weight of SF Symbols, drawn in `currentColor` so a button's text colour is theirs. For a button
 * that says what it does in words as well: the icon is decoration (`aria-hidden`), the label is the name.
 */
function Icon({ children, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      className="wd-icon"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/** A microphone (Dictate). */
export function MicIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="5.75" y="1.5" width="4.5" height="8" rx="2.25" />
      <path d="M3.25 7.5a4.75 4.75 0 0 0 9.5 0M8 12.25V14.5" />
    </Icon>
  );
}

/** A window with a pane down its right side (Open side pane). */
export function SidebarRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2.25" />
      <path d="M10 2.75v10.5" />
    </Icon>
  );
}
