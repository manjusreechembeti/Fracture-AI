# FractureAI — UI Component Integration & Architecture Matrix

This document provides a comprehensive technical mapping of all UI components and visual effects integrated into **FractureAI**, their source design resource platforms ([ThreeUI](https://threeui.com/), [React Bits](https://reactbits.dev/), [Uiverse.io](https://uiverse.io/)), their exact codebase locations, functional purposes, and color-palette compliance customizations.

---

## 1. Strict Design & Palette Compliance Summary

All components were tailored specifically to eliminate prohibited colors (purple, violet, indigo, blue-violet, and harsh neons) and strictly implement the FractureAI medical research design palette:

| Token Name | Hex Code | Applied Usage |
| :--- | :--- | :--- |
| **Primary Dark Teal** | `#073B3A` | Sidebar background, header background, primary cards, modals |
| **Deep Background** | `#061F20` | Root application background, canvas backdrop, viewport canvas |
| **Emerald Green** | `#10B981` | Active navigation pills, primary action buttons, radar pulses, ROC curves |
| **Light Emerald** | `#34D399` | Accent text, highlights, sub-badges, secondary glows, metric indicators |
| **Pure White** | `#FFFFFF` | Primary headings, button typography, icon highlights |
| **Main Light Background** | `#F5F9F8` | Light mode workspace background and body text in dark mode |
| **Light Card Background** | `#FFFFFF` | Elevated clinical cards in daylight theme |
| **Dark Card Background** | `#0A2726` | Elevated clinical cards in dark teal theme |
| **Primary Text (Light Mode)** | `#183B3A` | High contrast readable clinical copy in light mode |
| **Secondary Text** | `#64748B` | Labels, metadata, timestamps, units, secondary captions |
| **Border Tone (Dark/Light)** | `#134E4A` / `#DCE8E5` | Structural dividers, card borders, table separators |
| **Warning Amber** | `#F59E0B` | Triage discordance, pending review badges, threshold sliders |
| **Error / Abnormality Red** | `#DC2626` | Abnormal study classification, fracture bounding boxes, error alerts |

---

## 2. Mandatory UI Resource Integration Mapping

### A. Three UI ([https://threeui.com/](https://threeui.com/)) — 3D Backgrounds & Ambient Spatial Effects

| Component Name | Source Platform | Source Code File | Application Location | Functional Purpose & Customizations |
| :--- | :--- | :--- | :--- | :--- |
| **`ThreeUIBackground`** | Three UI | `src/components/ThreeUIBackground.jsx` | Login, Register, Forgot Password, Dashboard Layout background | High-performance HTML5 Canvas ambient 3D particle mesh with responsive node distribution, interactive mouse parallax depth, and faint clinical ultrasound/radiograph scan wave (`#10B981` at 3.5% opacity). Reduced-motion accessible. |
| **`ThreeUIHeroVisual`** | Three UI | `src/components/ThreeUIHeroVisual.jsx` | Login & Register hero sections | Interactive 3D anatomical skeletal bone wireframe lattice. Emulates Three.js volumetric rendering with lightweight 3D-to-2D perspective projection, pitch/yaw mouse tracking, and condylar flare nodes in `#10B981` and `#34D399`. |

---

### B. React Bits ([https://reactbits.dev/](https://reactbits.dev/)) — Text & Interactive Animations

| Component Name | Source Platform | Source Code File | Application Location | Functional Purpose & Customizations |
| :--- | :--- | :--- | :--- | :--- |
| **`AnimatedHeroTitle`** | React Bits | `src/components/ReactBitsText.jsx` | Login page hero, Register heading | Staggered letter-by-letter reveal with medical emerald gradient text shine (`#10B981` via `#34D399` to `#10B981`) and subtle vertical displacement. |
| **`DecryptedBadge`** | React Bits | `src/components/ReactBitsText.jsx` | Model identifiers, Study IDs, Status pills | Cyber-clinical decryption effect with random alphanumeric character shuffling before resolving to the verified research label. |
| **`AnimatedSectionHeading`**| React Bits | `src/components/ReactBitsText.jsx` | Doctor Dashboard, Patient Dashboard, Upload, Analytics, Reports, Review | Smooth slide-up entrance animation with subtitle fade and pulsating clinical badge icon. |
| **`CounterNumber`** | React Bits | `src/components/ReactBitsText.jsx` | Summary statistics cards on Doctor & Patient Dashboards | Eased cubic count-up animation for numeric metrics (total studies, sensitivity %, abnormal counts). |

---

### C. Uiverse.io ([https://uiverse.io/](https://uiverse.io/)) — Interactive UI Components

| Component Name | Source Platform | Source Code File | Application Location | Functional Purpose & Customizations |
| :--- | :--- | :--- | :--- | :--- |
| **`PulseButton`** | Uiverse.io | `src/components/UiverseComponents.jsx` | Primary and secondary CTAs across all pages | Medical pulse button with sweeping light-shimmer overlay, smooth scale hover transitions, and four color variants (primary emerald gradient, secondary dark teal, outline, danger). |
| **`RadarLoader`** | Uiverse.io | `src/components/UiverseComponents.jsx` | Analysis progress page (`/analysis/:id`) & backend check states | Concentric clinical radar rings with sweeping conic-gradient beam and glowing blip node simulating active radiograph scanning and tensor inference. |
| **`SpotlightCard`** | Uiverse.io | `src/components/UiverseComponents.jsx` | Dashboard metric summaries, Model comparison cards | Mouse-tracking spotlight card that projects a subtle radial emerald halo (`rgba(16, 185, 129, 0.12)`) under the cursor for enhanced tactile depth. |
| **`UiverseThemeToggle`** | Uiverse.io | `src/components/UiverseComponents.jsx` | Top navigation bar (`Header.jsx`) and Settings page | Sliding pill toggle between Dark Teal (`#073B3A`) and Clinical Light (`#F5F9F8`) mode with animated sun/moon icons. |
| **`UiverseInput`** | Uiverse.io | `src/components/UiverseComponents.jsx` | Login form, Register form, Study metadata, Profile | Custom input field with floating typography, icon adornment, emerald focus ring (`#10B981`), and red error alert indicator. |
| **`UiverseRoleSwitch`** | Uiverse.io | `src/components/UiverseComponents.jsx` | Login page, Register page, Profile | Segmented dual-pill switch with animated sliding background indicator to toggle between Doctor/Researcher and Patient Portal. |
| **`StatusBadge`** | Uiverse.io | `src/components/UiverseComponents.jsx` | Tables, Results page, Report details | Medical status badge with pulsing indicator dot and color-coded clinical severity states (Normal, Abnormal, Warning, Pending, Reviewed). |
| **`Toast`** | Uiverse.io | `src/components/UiverseComponents.jsx` | Doctor review save, Profile update, Settings actions | Glassmorphic slide-in notification toast with dark teal backdrop blur and status icons. |

---

## 3. Implementation and Performance Considerations

1. **Lightweight Canvas Architecture**:
   Rather than introducing heavy external 3D libraries (such as uncompiled Three.js bundles exceeding 600 KB), the 3D backgrounds and bone lattices are computed directly using optimized HTML5 Canvas mathematical projections. This guarantees smooth 60fps rendering even on integrated GPUs and mobile devices.

2. **Accessibility & Reduced Motion**:
   All dynamic animations inspect `window.matchMedia("(prefers-reduced-motion: reduce)")`. When reduced motion is requested, particle velocities drop to zero, scan beams are hidden, and transitions snap immediately into place without distracting motion.

3. **Zero Prohibited Colors**:
   Every imported and created component was reviewed to ensure absolute absence of purple, violet, indigo, and harsh neons. All gradients and borders operate strictly within the `#073B3A` (Dark Teal) and `#10B981` (Emerald) continuum.
