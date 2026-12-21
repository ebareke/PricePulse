/**
 * A small inline-SVG icon set, drawn to a consistent 24x24 grid with a
 * 1.8 stroke so icons sit evenly beside 16pt button labels.
 *
 * Deliberately hand-rolled rather than pulled from an icon package:
 * both apps already depend on react-native-svg, and only the handful of
 * glyphs below are ever used. Icons are decorative — the Button and
 * IconButton components carry the accessible name.
 */
import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconProps = {
  /** Defaults to 18 so the glyph is slightly smaller than its label. */
  size?: number;
  color?: string;
};

function Base({
  size = 18,
  color = '#FFFFFF',
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </Svg>
  );
}

export const CameraIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.3l1.2-2h7l1.2 2h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 3 17.5v-9Z" />
    <Circle cx="12" cy="13" r="3.4" />
  </Base>
);

export const ImageIcon = (p: IconProps) => (
  <Base {...p}>
    <Rect x="3" y="5" width="18" height="14" rx="2" />
    <Circle cx="8.5" cy="10" r="1.6" />
    <Path d="m4 17 4.5-4.5 3.5 3L15.5 12 20 16.5" />
  </Base>
);

export const SaveIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 3h11l3 3v15H5z" />
    <Path d="M8 3v6h7V3M8 21v-6h8v6" />
  </Base>
);

export const TrashIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M4 7h16M10 7V5h4v2M6 7l1 13h10l1-13" />
    <Path d="M10.5 11v5.5M13.5 11v5.5" />
  </Base>
);

export const DownloadIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 3v12M7.5 10.5 12 15l4.5-4.5" />
    <Path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17" />
  </Base>
);

export const UploadIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 15V3M7.5 7.5 12 3l4.5 4.5" />
    <Path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17" />
  </Base>
);

export const LockIcon = (p: IconProps) => (
  <Base {...p}>
    <Rect x="4.5" y="10" width="15" height="10.5" rx="2" />
    <Path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
  </Base>
);

export const PlusIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 5v14M5 12h14" />
  </Base>
);

export const PinIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M19 10c0 5.5-7 11-7 11s-7-5.5-7-11a7 7 0 0 1 14 0Z" />
    <Circle cx="12" cy="10" r="2.6" />
  </Base>
);

export const CrosshairIcon = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="7" />
    <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
  </Base>
);

export const MicIcon = (p: IconProps) => (
  <Base {...p}>
    <Rect x="9" y="3" width="6" height="11" rx="3" />
    <Path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
  </Base>
);

export const StopIcon = (p: IconProps) => (
  <Base {...p}>
    <Rect x="6" y="6" width="12" height="12" rx="2" />
  </Base>
);
