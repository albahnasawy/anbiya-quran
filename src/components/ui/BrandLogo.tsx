import React, { useId } from "react";

/**
 * Centralized brand emblem & pure-vector Arabic calligraphic wordmark
 * used across the Welcome Splash (`/`), Navbar, Footer, and error boundaries.
 */
export type BrandLogoSize = "sm" | "md" | "lg" | "hero";

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  sm: "h-9 w-9 rounded-[10px]",
  md: "h-11 w-11 rounded-xl",
  lg: "h-16 w-16 rounded-2xl",
  hero: "h-28 w-28 rounded-[26px] sm:h-32 sm:w-32 sm:rounded-[30px]",
};

export function BrandLogo({
  size = "sm",
  animated = false,
  className = "",
}: {
  size?: BrandLogoSize;
  animated?: boolean;
  className?: string;
}) {
  const boxClass = SIZE_CLASSES[size];
  const src = size === "sm" || size === "md" ? "/icons/icon-192.png" : "/icons/icon-512.png";

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-[#061E14] ring-1 ring-[#D4AE6A]/40 shadow-md ${boxClass} ${
        animated ? "animate-welcome-logo" : ""
      } ${className}`}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        className="h-full w-full object-cover"
        decoding="async"
      />
    </span>
  );
}

/**
 * Pure outlined vector (<path>) Arabic Kufi calligraphic wordmark for «الأنبياء في القرآن».
 * Zero font dependency; adapts automatically to Paper/Sepia (deep emerald) and Night (brushed gold).
 */
export function BrandWordmark({
  variant = "auto",
  className = "h-10 w-auto",
  decorative = true,
}: {
  variant?: "auto" | "gold" | "emerald";
  className?: string;
  decorative?: boolean;
}) {
  const rawId = useId();
  const gradId = `anbiya-gold-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const fillAttr =
    variant === "gold"
      ? `url(#${gradId})`
      : variant === "emerald"
        ? "#0F5132"
        : undefined;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-170 -1600 3800 3230"
      className={`${className} ${variant === "auto" ? "brand-wordmark-auto" : ""}`}
      style={
        variant === "auto"
          ? ({ ["--brand-gold-fill" as string]: `url(#${gradId})` } as React.CSSProperties)
          : undefined
      }
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : "الأنبياء في القرآن"}
    >
      <defs>
        <linearGradient
          id={gradId}
          gradientUnits="userSpaceOnUse"
          x1="600"
          y1="-1396"
          x2="2470"
          y2="1450"
        >
          <stop stopColor="#FFEDAD" />
          <stop offset="0.39" stopColor="#D9A84C" />
          <stop offset="0.66" stopColor="#F5D487" />
          <stop offset="1" stopColor="#D5A24B" />
        </linearGradient>
      </defs>
      <g fill={fillAttr}>
        <path d="M476 -516H478V-603Q551 -431 688 -357H479Q433 -357 404.0 -327.0Q375 -297 375 -258Q375 -220 404.0 -189.0Q433 -158 479 -158H639L710 0H252V89Q178 -85 43 -158H236Q217 -203 217 -258Q217 -370 296 -444Q373 -514 476 -516Z" />
        <path d="M1179 0H1081Q990 0 925.5 -64.0Q861 -128 861 -220V-798H773Q946 -872 1019 -1007L1021 -217Q1021 -193 1038 -177Q1055 -158 1081 -158H1179Z" />
        <path d="M1126 288 1006 167 1126 46 1247 167ZM1160 0V-158H1303Q1327 -158 1346 -177Q1363 -194 1363 -220V-340H1274Q1448 -415 1522 -550V-220Q1522 -187 1514 -158H1646V0ZM1366 288 1247 167 1366 46 1486 167Z" />
        <path d="M1611 0V-158H1753Q1779 -158 1796 -177Q1814 -194 1814 -220V-340H1726Q1899 -415 1972 -550V-220Q1972 -187 1965 -158H2086V0ZM1724 287 1605 166 1724 46 1844 166Z" />
        <path d="M2338 -600 2218 -721 2338 -842 2457 -721ZM2070 0V-158H2207Q2233 -158 2250 -177Q2267 -194 2267 -220V-340H2179Q2352 -415 2426 -550V-220Q2426 -128 2361 -65Q2297 0 2207 0Z" />
        <path d="M2580 -984Q2537 -1086 2455 -1131H2570Q2558 -1158 2558 -1190Q2558 -1256 2605.5 -1299.0Q2653 -1342 2714 -1342V-1396Q2758 -1292 2839 -1247H2715Q2688 -1247 2670.5 -1230.0Q2653 -1213 2653 -1190Q2653 -1167 2670.5 -1149.0Q2688 -1131 2715 -1131H2810L2852 -1036H2580ZM2832 161Q2862 105 2930 78Q2869 0 2832 0Q2793 0 2732 78Q2800 105 2832 161ZM2842 353Q2732 209 2592 161V46Q2592 1 2649 -79Q2592 -134 2592 -220V-798H2504Q2677 -872 2751 -1008L2752 -217Q2752 -193 2769 -177Q2786 -158 2826 -158Q2866 -158 2884.0 -176.0Q2902 -194 2902 -220V-1008Q2979 -872 3152 -798H3064V-220Q3064 -144 3020 -79Q3064 -1 3064 46V161Q2964 190 2842 353Z" />
        <path d="M3270 830 V-798 H3182 Q3355 -872 3428 -1007 L3430 830 Q3430 1320 2940 1320 H1530 Q1310 1320 1200 1430 Q1280 1162 1590 1162 H2940 Q3270 1162 3270 830Z" />
        <path d="M307.97 1125.95Q195.6 1122.33 146.3 1069.4Q112.95 1036.05 108.96 1004.88Q104.97 973.7 104.97 924.4V851.17H41.17Q167.32 796.8 220.25 546.67L219.53 950.5Q229.67 1003.42 311.6 1009.95H392.07Q473.27 1003.42 482.7 950.5V561.17Q535.62 660.5 662.5 713.42H598.7V924.4Q598.7 973.7 593.99 1004.88Q589.27 1036.05 556.65 1069.4Q507.35 1122.33 394.97 1125.95ZM350.75 683.7 263.02 595.98 350.75 508.25 437.75 595.98Z" />
        <path d="M974.98 182.0Q964.83 221.88 938.0 254.14Q911.17 286.4 865.5 286.4Q838.67 286.4 803.15 269.36Q767.62 252.33 735.73 252.33Q703.83 252.33 689.33 286.4H659.6Q670.48 245.08 697.66 213.54Q724.85 182.0 761.83 182.0Q793.73 182.0 829.61 197.23Q865.5 212.45 896.67 212.45Q930.02 212.45 945.98 182.0ZM782.12 965.0V458.95H718.33Q843.75 405.3 896.67 307.43L898.12 965.0Z" />
        <path d="M1215.68 850.45H1258.45V965.0H1215.68V1008.5Q1215.68 1075.92 1168.55 1121.6Q1133.75 1157.12 1087.35 1165.1V1233.25Q1032.98 1107.1 934.38 1053.45H1056.9Q1075.75 1053.45 1088.08 1040.4Q1100.4 1027.35 1100.4 1008.5V791.0L1099.68 718.5H1035.88Q1162.03 665.58 1215.68 566.98Z" />
        <path d="M1602.83 516.95 1516.55 429.95 1602.83 342.95 1689.83 429.95ZM1429.55 516.95 1341.83 429.95 1429.55 342.95 1516.55 429.95ZM1694.18 850.45H1771.03V965.0H1239.6V850.45H1324.43V770.7Q1324.43 661.23 1372.28 620.99Q1420.13 580.75 1499.51 580.75Q1578.9 580.75 1594.85 580.75Q1667.35 580.75 1694.18 527.83ZM1584.7 850.45V700.38H1546.28Q1514.38 700.38 1493.35 700.38Q1472.33 700.38 1456.38 715.96Q1440.43 731.55 1440.43 774.33V850.45Z" />
        <path d="M1879.05 108.05Q1931.98 205.93 2057.4 259.58H1993.6V805.5Q1993.6 872.2 1946.48 918.6Q1899.35 965.0 1834.1 965.0H1765.95V850.45H1834.1Q1851.5 850.45 1864.55 837.4Q1877.6 824.35 1877.6 805.5Z" />
        <path d="M2171.23 965.0V582.92V259.58H2107.43Q2232.85 205.93 2285.78 108.05L2287.23 965.0Z" />
        <path d="M2701.78 658.36Q2687.86 653.14 2676.84 653.14Q2661.18 653.14 2646.39 666.77Q2631.6 680.4 2631.6 721.0Q2631.6 785.38 2632.18 792.92V895.0H2480.22V946.62Q2436.72 845.7 2357.84 803.36H2539.96V710.56Q2539.96 622.98 2578.24 590.79Q2616.52 558.6 2659.73 558.6Q2702.94 558.6 2715.7 558.6Q2773.7 558.6 2795.16 516.26V803.36H2856.06V895.0H2701.78ZM2665.82 1090.46 2596.22 1021.44 2665.82 951.26 2734.84 1021.44ZM2526.04 1090.46 2457.02 1021.44 2526.04 951.26 2596.22 1021.44Z" />
        <path d="M3200.0 895.0H2836.34V803.36H2904.2V739.56Q2904.2 651.98 2942.48 619.79Q2980.76 587.6 3044.27 587.6Q3107.78 587.6 3120.54 587.6Q3178.54 587.6 3200.0 545.26ZM3112.42 803.36V683.3H3081.68Q3056.16 683.3 3039.34 683.3Q3022.52 683.3 3009.76 695.77Q2997.0 708.24 2997.0 742.46V803.36ZM3078.78 536.56 3008.6 466.96 3078.78 397.36 3147.8 466.96Z" />
      </g>
    </svg>
  );
}
