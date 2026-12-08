---
name: RehabTrack
description: Stroke rehabilitation monitoring for simple daily tracking.
colors:
  primary: "#1470B8"
  primary-dark: "#0B2E4F"
  primary-tint: "#EAF4FD"
  secondary: "#0F5A93"
  secondary-tint: "#D9EEFC"
  teal: "#14B8A6"
  teal-dark: "#0B7A6D"
  teal-tint: "#DDF6F2"
  coral: "#FF7A59"
  coral-dark: "#B2411F"
  coral-tint: "#FFE9E1"
  neutral-bg: "#F4F9FF"
  surface: "#FFFFFF"
  text: "#112B46"
  text-muted: "#55708C"
  border: "#B9D6EE"
  success: "#16845B"
  success-tint: "#DCF6EA"
  warning: "#B86018"
  warning-tint: "#FFF0DF"
  due: "#936216"
  due-tint: "#FFF5D9"
typography:
  display:
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    fontSize: "0.85rem"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  sm: "8px"
  md: "12px"
  lg: "18px"
spacing:
  1: "8px"
  2: "12px"
  3: "16px"
  4: "24px"
  5: "32px"
  6: "48px"
components:
  button-primary:
    backgroundColor: "linear-gradient(135deg, #F2653F 0%, #B2411F 100%)"
    textColor: "{colors.surface}"
    rounded: "25px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "25px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "24px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    height: "48px"
---

# Design System: RehabTrack

## Overview

**Creative North Star: “The Clear Care Log”**

RehabTrack’s interface is calm, clinical, and simple. Its visual system supports an everyday record-keeping task: patients and caregivers log rehabilitation activity while healthcare workers review plans and progress. Clear labels, familiar controls, and compact layouts keep common actions easy to scan. The refreshed overview mockup adds restrained teal and coral accents while keeping navy and blue as the structural colors.

Use navy and blue for navigation, identity, and hierarchy. Teal distinguishes exercise and positive activity, while coral identifies the primary action and plan category. White surfaces and pale blue backgrounds keep screens open; green and amber retain their semantic roles for completion and warnings. Controls are practical and compact, while cards use gentle shadows to separate working areas.

**Key Characteristics:**
- Navy and blue structure with sparing teal and coral accents
- Plus Jakarta Sans across headings, body text, and controls
- Compact, familiar form and dashboard patterns
- Gentle card elevation over pale blue surfaces

## Colors

The palette pairs deep care-team navy and clear blue with sparing teal and coral accents and quiet blue-tinted neutrals.

### Primary
- **Care-Team Blue** (`#1470B8`): Logo gradient, primary navigation endpoint, and blue category.
- **Deep Care-Team Navy** (`#0B2E4F`): Text emphasis, hero banner, and active navigation.
- **Pale Blue Tint** (`#EAF4FD`): Selected, supporting, and table header surfaces.

### Secondary
- **Slate Blue** (`#0F5A93`): Secondary emphasis and hero gradient.
- **Mist Blue** (`#D9EEFC`): Secondary button and supporting surface tint.

### Accent
- **Fresh Teal** (`#14B8A6`) and **Deep Teal** (`#0B7A6D`): Brand mark gradient, exercise category, and positive activity.
- **Warm Coral** (`#FF7A59`) and **Accessible Coral** (`#B2411F`): Decorative hero accents, role chip, and primary action gradient. Use the darker coral for text or solid fills that carry white text.

### Neutral
- **Cool Blue Background** (`#F4F9FF`): Page background.
- **White Surface** (`#FFFFFF`): Cards, forms, and controls.
- **Slate Ink** (`#112B46`): Primary text.
- **Muted Slate** (`#55708C`): Supporting text and metadata.
- **Blue Border** (`#B9D6EE`): Borders and dividers.

### Semantic
- **Recovery Green** (`#16845B`) with **Pale Green** (`#DCF6EA`): Completed and positive states.
- **Warm Amber** (`#B86018`) with **Pale Amber** (`#FFF0DF`): Warnings and missed activities.
- **Due Ochre** (`#936216`) with **Pale Due Tint** (`#FFF5D9`): Due-soon states.

## Typography

**Display Font:** Plus Jakarta Sans (with Segoe UI, system UI, sans-serif fallbacks)  
**Body Font:** Plus Jakarta Sans (with Segoe UI, system UI, sans-serif fallbacks)

**Character:** Plus Jakarta Sans gives headings, controls, and activity details a consistent, compact shape. The bundled Latin font is loaded locally from `public/fonts/`.

### Hierarchy
- **Display** (800, `2.25rem`, `1.2` line-height): Page-level headings.
- **Headline** (600, `1.75rem`, `1.2` line-height): Section headings.
- **Title** (600, `1.375rem`, `1.2` line-height): Card and subsection headings.
- **Body** (400, `1rem`, `1.55` line-height): Instructions and general content; paragraphs are capped at `68ch`.
- **Label** (600, `0.85rem`): Form labels and compact metadata; uppercase labels use increased tracking only where defined.

## Layout

The app uses a centered content container capped at `1120px`. Dashboards pair a `240px` sticky white sidebar with a flexible main area on wide screens, then replace the sidebar with a fixed bottom navigation at `900px` and below. The dashboard welcome banner is a wide navy-to-blue gradient with quiet teal and coral circles. Cards and forms use simple grids that collapse to one column on narrow screens. Spacing follows the `8, 12, 16, 24, 32, 48px` rhythm; forms and action groups generally use the smaller steps.

## Elevation & Depth

Depth comes from white surfaces over a pale blue page, fine blue borders, and gentle shadows. Cards use `0 3px 12px rgba(10, 74, 122, 0.08)`; floating or modal elements use `0 10px 28px rgba(10, 74, 122, 0.14)`. Hover states may lift interactive cards slightly. Preserve the practical, compact feel and avoid layering several shadows on one surface.

## Shapes

The shape language is restrained: `8px` for controls and small notices, `12px` for cards, and `18px` for larger panels. Inputs have clear borders and visible focus outlines. Use pill shapes for compact statuses and toggles where the existing component does so; keep primary cards softly rounded rather than pill-like.

## Components

### Buttons
- **Shape:** Pill-shaped buttons (`25px` radius); standard controls are at least `48px` high, with compact variants at `40px`.
- **Primary:** A darker coral to warm coral gradient with white text and a gentle shadow; secondary and ghost actions use white surfaces with outlined blue text.
- **Hover / Focus:** Hover treatments deepen the gradient or tint and strengthen the shadow. Keyboard focus is visible; fields use a blue focus ring.

### Cards / Containers
- **Corner Style:** `12px` for standard cards.
- **Background:** White against the Cool Blue Background, with a fine Blue Border.
- **Depth:** Gentle card shadow; stronger elevation only for overlays and floating surfaces.
- **Padding:** Usually `16–24px`, with compact cards using `16px`.

### Dashboard Summary Cards
- Use blue for patient counts, teal for exercise or positive activity, and coral for plans or remaining/missed activity.
- Pair each large value with a small line icon and a pale tonal circle; keep labels explicit.

### Patient Rows
- Pair names with teal-to-blue initials avatars. Render patient codes in compact blue chips with a separate copy button, and status as a text-and-dot pill.
- Keep the table horizontally scrollable on narrow screens; retain the same row information and actions.

### Inputs
- **Shape:** `8px` corners with a solid Blue Border.
- **Treatment:** White background, Slate Ink text, Inter typography, and a clear focus outline. Keep labels visible above fields and supporting hints adjacent to the relevant input.

### Navigation
- **Desktop:** Sticky pale-blue sidebar; current destination uses Care-Team Navy with white text.
- **Mobile:** Fixed white bottom bar with compact icon-and-label controls; current destination uses a pale blue selected surface and navy text.

### Status Tags
- Use semantic colors to distinguish upcoming, due, completed, and missed activity. Keep the text label visible so color is not the only status cue.

## Do's and Don'ts

- **Do** use Care-Team Navy for high-priority actions and active navigation.
- **Do** preserve readable labels and visible keyboard focus states.
- **Do** use semantic colors consistently for activity states.
- **Do** keep dashboard content scannable and forms compact.
- **Don't** use color alone to communicate activity status.
- **Don't** add decorative visual treatments that compete with schedules, instructions, or progress data.
- **Don't** imply diagnosis or treatment advice in interface copy; RehabTrack is a monitoring and record-keeping tool.
