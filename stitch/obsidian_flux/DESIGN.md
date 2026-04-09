# Design System Specification: The Kinetic Architect

## 1. Overview & Creative North Star
**Creative North Star: "The Kinetic Architect"**
This design system moves beyond the static "dashboard" trope to create a high-performance environment that feels like a precision instrument. It draws inspiration from the focused productivity of VS Code and the refined spatial logic of Linear. 

The goal is to move from "Template UI" to "Bespoke Workspace." We achieve this through **Atmospheric Depth**—using shifts in light and tone rather than lines to define space—and **Intentional Asymmetry**, where the weight of the sidebar and information density of the workspace create a professional, editorial balance. It is a system designed for power users who value speed, clarity, and a sense of "digital craftsmanship."

---

## 2. Colors & Surface Logic

### The "No-Line" Rule
Traditional 1px solid borders are strictly prohibited for sectioning large layout blocks. Instead, define boundaries through **Background Shifts**. 
*   The Sidebar sits at `surface_container_low` (#1c1b1b).
*   The Main Workspace sits at `surface` (#131313).
*   Contextual panels (Properties/Logs) use `surface_container_lowest` (#0e0e0e).
This creates a natural, structural rhythm that doesn't "trap" the eye in boxes.

### Surface Hierarchy & Nesting
Treat the UI as a series of nested physical layers. 
*   **Lowest Level:** `surface_container_lowest` (#0e0e0e) — Used for background "voids" or deep log views.
*   **Base Level:** `surface` (#131313) — The canvas.
*   **Elevated Level:** `surface_container` (#201f1f) — Standard card backgrounds.
*   **Active Level:** `surface_container_highest` (#353534) — Floating modals or active state surfaces.

### The "Glass & Gradient" Rule
To add a premium signature, use **Glassmorphism** for transient elements like Tooltips and Popovers. Use `surface_bright` at 60% opacity with a `20px` backdrop-blur. 
For main CTAs, apply a **Subtle Kinetic Gradient**: A linear-gradient from `primary` (#d2bbff) to `primary_container` (#7c3aed) at a 135-degree angle. This provides a "pulse" of energy without the weight of a heavy 2010-era gradient.

---

## 3. Typography
The system utilizes **Inter** for all UI elements to ensure maximum legibility, paired with a high-contrast scale to establish an editorial hierarchy.

*   **Display (lg/md):** Reserved for high-level analytics and empty states. Letter-spacing: -0.02em.
*   **Headline & Title:** Used for view titles and card headers. Bold weights (600+) create an authoritative anchor for each section.
*   **Body (md/sm):** The workhorse. Always use `on_surface` (#e5e2e1) for high-contrast reading and `on_surface_variant` (#ccc3d8) for supporting metadata.
*   **Monospace Utility:** All log streams, API keys, and cron expressions must use a monospace font (JetBrains Mono or Roboto Mono) at `label-md` size to signal "System Output."

---

## 4. Elevation & Depth

### The Layering Principle
Depth is achieved through tonal stacking. A "Wizard Step" card should not have a shadow; it should be a `surface_container_high` (#2a2a2a) block sitting on a `surface` background. This creates "Soft Lift."

### Ambient Shadows
When an element must float (e.g., a context menu), use an **Ambient Shadow**:
*   `box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.05);`
The "shadow" is actually a dark void, while the 1px interior glow (the Ghost Border) defines the shape.

### The "Ghost Border" Fallback
If an edge requires definition for accessibility (e.g., an input field), use the **Ghost Border**: `outline_variant` (#4a4455) at 40% opacity. Never use 100% opaque borders.

---

## 5. Components

### Primary Buttons & Chips
*   **Buttons:** `primary` (#d2bbff) background with `on_primary_fixed` (#25005a) text. Corners are strictly `DEFAULT` (8px). 
*   **Chips:** Use "Ghost" styling. A background of `primary_container` at 15% opacity with `primary` text. This avoids the "heavy pill" look.

### Complex Editors & Log Views
*   **The Log View:** Use `surface_container_lowest`. No borders. Use a `32px` left-padding gutter for line numbers. Success logs use `tertiary` (#ffb784); errors use `error` (#ffb4ab).
*   **Data Tables:** Forbid dividers. Use `16px` of vertical white space between rows. The "Header" should be `label-sm` in all-caps with `0.05em` tracking.

### Wizard Steps
Instead of a standard horizontal bar, use an **Asymmetric Vertical Stepper** on the left of the modal. Active steps use a `primary` glow; inactive steps use `surface_container_highest`.

### Progress Bars
Progress bars should be slim (4px height). The track is `surface_container_highest`, and the indicator is a gradient of `primary` to `secondary`. For "Running" states, apply a subtle CSS shimmer animation to the indicator.

---

## 6. Do's and Don'ts

### Do:
*   **Use Negative Space:** Give complex data tables "room to breathe" (minimum 24px padding).
*   **Tonal Hover States:** On hover, shift a card from `surface_container` to `surface_container_high`. Avoid changing border colors.
*   **Subtle Motion:** All transitions (hover, modal entry) should use a `cubic-bezier(0.4, 0, 0.2, 1)` easing over 200ms.

### Don't:
*   **Don't use pure black (#000):** It kills the depth. Use `surface_container_lowest` (#0e0e0e) for the darkest areas.
*   **Don't use 100% Opacity Dividers:** If you must use a line, use `outline_variant` at 20% opacity.
*   **Don't center-align everything:** Maintain a "left-aligned" professional bias to mimic code editors and technical documentation.