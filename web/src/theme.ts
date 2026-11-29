import { createTheme, defaultVariantColorsResolver, type MantineColorsTuple, type VariantColorsResolver } from '@mantine/core'

// FREES 2 foundations (F2-1). The values are the Figma file's `FREES 2 · Theme`
// variables; `f2tokens.css` carries the same tokens as CSS variables, and the
// entry points load it with the Geist faces.

/** The accent ramp. It replaces Mantine's `teal`, so every `color="teal"` and
 *  the primary colour take the FREES 2 green without touching each caller.
 *  Shade 6 is `accent/default` in light mode, shade 3 in dark mode. */
const accent: MantineColorsTuple = [
  '#E3F5EE', '#C3EBDC', '#7FE3C4', '#34D3A6', '#12B886',
  '#0A8F69', '#087A5A', '#086E52', '#065A43', '#044534',
]

/** Dark mode surfaces: text, dimmed, borders, then `bg/subtle`, `bg/app`. */
const dark: MantineColorsTuple = [
  '#FAFAF7', '#C9CDD3', '#A3A9B2', '#8E949D', '#353B44',
  '#262B33', '#1B1F25', '#0D0F12', '#0A0C0F', '#07080A',
]

/** Warm light greys: hover `bg/subtle`, borders, `text/secondary`, ink. */
const gray: MantineColorsTuple = [
  '#F7F7F3', '#F2F2EC', '#E9E8E1', '#E4E3DB', '#CFCEC5',
  '#A9ADB3', '#5E646D', '#4A4F57', '#2E333A', '#15181D',
]

/** Text on a filled accent follows the colour scheme: white on the dark green
 *  of light mode, `accent/on` ink on the bright green of dark mode. Mantine's
 *  `autoContrast` resolves in JavaScript against the light shade only, so it
 *  would put white on `#34D3A6` (1.8:1). An explicit shade (`teal.7`) is the
 *  same in both schemes and keeps Mantine's answer. */
const variantColorResolver: VariantColorsResolver = (input) => {
  const colors = defaultVariantColorsResolver(input)
  const color = input.color ?? input.theme.primaryColor
  if (input.variant === 'filled' && color === 'teal') return { ...colors, color: 'var(--f2-accent-on, #fff)' }
  return colors
}

/** The Mantine theme shared by the app and the static book. */
export const theme = createTheme({
  primaryColor: 'teal',
  primaryShade: { light: 6, dark: 3 },
  autoContrast: true,
  variantColorResolver,
  colors: { teal: accent, dark, gray },
  fontFamily: "'Geist Variable', ui-sans-serif, system-ui, sans-serif",
  fontFamilyMonospace: "'Geist Mono Variable', ui-monospace, 'SF Mono', Menlo, monospace",
  headings: { fontWeight: '600' },
  defaultRadius: 'md',
  radius: { xs: '4px', sm: '6px', md: '10px', lg: '14px', xl: '20px' },
  shadows: {
    sm: '0 1px 2px rgba(13, 15, 20, 0.06), 0 4px 16px -4px rgba(13, 15, 20, 0.08)',
    md: '0 2px 6px rgba(13, 15, 20, 0.08), 0 16px 40px -8px rgba(13, 15, 20, 0.16)',
  },
})
