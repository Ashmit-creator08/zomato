---
name: Nocturne Dining
colors:
  surface: '#121317'
  surface-dim: '#121317'
  surface-bright: '#38393e'
  surface-container-lowest: '#0d0e12'
  surface-container-low: '#1a1b20'
  surface-container: '#1f1f24'
  surface-container-high: '#292a2e'
  surface-container-highest: '#343439'
  on-surface: '#e3e2e8'
  on-surface-variant: '#d1c5b4'
  inverse-surface: '#e3e2e8'
  inverse-on-surface: '#2f3035'
  outline: '#9a8f80'
  outline-variant: '#4e4639'
  surface-tint: '#e9c17b'
  primary: '#ffdda5'
  on-primary: '#422d00'
  primary-container: '#e8c07a'
  on-primary-container: '#6a4d12'
  inverse-primary: '#77591e'
  secondary: '#ffb3b0'
  on-secondary: '#680010'
  secondary-container: '#96041d'
  on-secondary-container: '#ff9e9c'
  tertiary: '#d7e2ff'
  on-tertiary: '#193057'
  tertiary-container: '#b1c6f6'
  on-tertiary-container: '#3d527b'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffdea8'
  primary-fixed-dim: '#e9c17b'
  on-primary-fixed: '#271900'
  on-primary-fixed-variant: '#5d4206'
  secondary-fixed: '#ffdad8'
  secondary-fixed-dim: '#ffb3b0'
  on-secondary-fixed: '#410007'
  on-secondary-fixed-variant: '#92001b'
  tertiary-fixed: '#d8e2ff'
  tertiary-fixed-dim: '#b1c6f6'
  on-tertiary-fixed: '#001a41'
  on-tertiary-fixed-variant: '#31466f'
  background: '#121317'
  on-background: '#e3e2e8'
  surface-variant: '#343439'
typography:
  display-lg:
    fontFamily: Playfair Display
    fontSize: 44px
    fontWeight: '600'
    lineHeight: 52px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Playfair Display
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Playfair Display
    fontSize: 24px
    fontWeight: '500'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Playfair Display
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  caption:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

BiteRank is a night-out luxury restaurant discovery application tailored for Bangalore diners seeking curated, high-end culinary experiences. The product evokes the atmosphere of an intimate, candlelit evening—sophisticated, effortless, and authoritative without feeling pretentious.

This design system blends **Dark Minimalism** with **Tonal Layering**. By eliminating light mode entirely, the interface mirrors the ambient lighting of upscale lounges and fine-dining rooms. High-contrast editorial serif typography pairs with clean geometric sans-serif UI controls, while subtle 1px hairline borders and soft inner glows give cards the tactile presence of brushed obsidian glass.

## Colors

The palette is strictly **dark-only** with no light mode equivalent, engineered to reduce eye strain in low-light evening environments while making food photography and key rankings pop.

### Surface Hierarchy
- **App Background (`#0B0C10`):** Deep obsidian canvas used for the root viewport.
- **Card Surface (`#14161C`):** Elevated charcoal surface for restaurant cards, editorial feature blocks, and bottom sheets.
- **Secondary Panel & Input Surface (`#1C1F28`):** Interactive recessed or raised containers for search bars, form fields, and filter drawers.
- **Hairline Borders (`rgba(255, 255, 255, 0.08)`):** 1px structural outlines separating tonal layers.

### Accents & Semantic Usage
- **Warm Gold (`#E8C07A`):** Reserved for primary call-to-action buttons, editorial rank badges (e.g., `#1 in Indiranagar`), active tab indicators, and keyboard/input focus rings.
- **Coral (`#FF5A5F`):** Used **exclusively** for rating stars and the BiteRank brand mark. Never use coral for generic buttons, alerts, or decorative backgrounds.

### Text Hierarchy
- **Headings (`#F4F1EA`):** Warm off-white for display titles, restaurant names, and primary labels.
- **Body (`#C8C3B8`):** Muted stone for descriptions, reviews, and secondary metadata.
- **Captions (`#8A857A`):** Low-contrast taupe for timestamps, distance indicators, and helper text.

## Typography

Typography pairs the editorial authority of **Playfair Display** with the crisp, approachable legibility of **Plus Jakarta Sans**.

- **Playfair Display** is reserved strictly for display headings, curated collection titles, and restaurant names. Its high-contrast strokes lend a magazine-grade luxury feel.
- **Plus Jakarta Sans** powers all UI controls, navigation, forms, ratings, neighborhood tags, and body copy.
- **Responsive Scaling:** Display and large headline levels above `32px` automatically step down to their `-mobile` tokens on viewports narrower than `640px` to preserve comfortable line lengths and prevent awkward wrapping of long restaurant names.

## Layout & Spacing

The layout uses a **fluid grid** built on a dense, breathable **8px (`0.5rem`) spacing scale**. This rhythm ensures high information density for restaurant discovery—allowing photography, rank badges, cuisine tags, and ratings to coexist cleanly—without feeling cramped.

- **Mobile (< 640px):** 4-column fluid grid with `1rem` (`16px`) gutters and `1.25rem` (`20px`) outer margins. Cards stack vertically or scroll in horizontal carousels with `1rem` gaps.
- **Tablet (640px – 1024px):** 8-column fluid grid with `1rem` gutters and `1.5rem` (`24px`) outer margins. Restaurant cards reflow into a 2-column grid.
- **Desktop (> 1024px):** 12-column fluid grid capped at a `1280px` max-width container, maintaining `1rem` gutters and `2rem` (`32px`) outer margins. Restaurant cards display in a 3- or 4-column grid depending on section hierarchy.

## Elevation & Depth

Rather than relying on heavy drop shadows—which disappear against a `#0B0C10` background—this design system conveys depth through **tonal layering** and **low-contrast hairline outlines**.

- **Tonal Steps:** Moving from the `#0B0C10` canvas to `#14161C` cards and `#1C1F28` interactive panels creates clear visual separation without harsh contrast.
- **Hairline Borders & Inner Glow:** Elevated cards and panels feature a `1px solid rgba(255, 255, 255, 0.08)` border paired with a subtle top-edge inner glow (`inset 0 1px 0 0 rgba(255, 255, 255, 0.06)`). This mimics the way overhead ambient light catches the edge of dark glass.
- **Interactive Lift:** On hover or press, cards subtly brighten their border opacity to `rgba(232, 192, 122, 0.35)` (warm gold) rather than casting larger shadows.

## Shapes

The shape language balances structured, generous containers with tactile, pill-shaped interactive controls:

- **Cards & Panels:** Use `16px` (`1rem`) to `20px` (`1.25rem`) border radius (`rounded-lg` to `rounded-xl`) to frame restaurant photography and editorial blocks softly.
- **Primary Buttons & Filter Chips:** Use a full `999px` pill radius to create an inviting, tappable silhouette that contrasts cleanly against rectangular card grids.
- **Input Fields:** Use `12px` (`0.75rem`) radius for search bars and form inputs, keeping them distinct from pill buttons.

## Components

### Buttons
- **Primary Action:** `999px` pill radius, `#E8C07A` (warm gold) background with `#0B0C10` dark text in `label-lg` (`600` weight). Hover state subtly lightens to `#F0CE8E`.
- **Secondary / Ghost:** `999px` pill radius, transparent or `#1C1F28` background, `1px solid rgba(255, 255, 255, 0.12)` border, and `#F4F1EA` text.

### Chips (Cuisine & Neighborhood Filters)
- `999px` pill radius, `8px 16px` padding, `#1C1F28` background, and `#C8C3B8` text in `label-sm`.
- **Active State:** `#E8C07A` border (`1px solid`), subtle gold-tinted background (`rgba(232, 192, 122, 0.12)`), and `#E8C07A` text.

### Cards (Restaurant Discovery)
- `#14161C` background, `16px`–`20px` border radius, `1px solid rgba(255, 255, 255, 0.08)` border with soft inner glow.
- **Content Structure:** Full-bleed `16:10` food/ambiance photography at the top, followed by `16px` (`space-md`) internal padding. Restaurant name in `Playfair Display` (`headline-sm`), neighborhood and price tier in `#8A857A` (`caption`), and coral (`#FF5A5F`) rating stars.

### Rank Badges
- Positioned at the top-left of featured restaurant cards or beside list items.
- `999px` pill or compact `8px` rounded badge with `#E8C07A` background and `#0B0C10` bold text (e.g., `#1`).

### Input Fields
- `#1C1F28` background, `12px` border radius, `1px solid rgba(255, 255, 255, 0.08)` border, `#F4F1EA` input text, and `#8A857A` placeholder text.
- **Focus State:** `1.5px solid #E8C07A` focus ring with no default browser outline.

### Lists, Checkboxes & Radio Buttons
- **Lists:** Separated by `1px solid rgba(255, 255, 255, 0.06)` dividers with `12px`–`16px` vertical padding.
- **Checkboxes & Radios:** `#1C1F28` fill with `rgba(255, 255, 255, 0.2)` border when unselected; `#E8C07A` fill with `#0B0C10` checkmark/dot when selected.