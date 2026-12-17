---
name: ui-craft
description: Design and implement distinctive, polished web interfaces for apps, product pages, and interactive tools. Use when a task calls for UI design or frontend implementation; adapt to the product and codebase instead of applying a generic visual preset.
---

# UI Craft

Create interfaces that feel intentionally art-directed for their product: clear, usable, memorable, and ready to run. Avoid defaulting to the familiar AI-generated dashboard or landing-page aesthetic.

## Work from the brief, not a template

- Inspect the existing app, its routes, components, styles, assets, and conventions before making changes. Preserve the working stack and fit the surrounding product.
- Infer the audience, task, content, and product character from the request and available project context. Ask one concise question only when a missing decision would materially change the result. Otherwise make a sensible choice and proceed.
- Identify the primary user action and make it visually obvious. Give the page a clear information hierarchy and enough real, specific content to make the design convincing.
- Before coding, choose a compact visual direction that fits the product: for example, editorial, utilitarian, warm, technical, playful, archival, or luxurious. Derive color, type, spacing, shape, imagery, and motion from that direction. Do not force a prescribed palette, font, layout, or aesthetic onto every project.
- Make at least one deliberate, product-relevant visual decision that gives the interface its own identity, such as a distinctive typographic pairing, composition, illustration, data treatment, navigation pattern, or restrained signature detail. Prefer a few coherent decisions over decoration everywhere.

## Avoid the stock AI look

Do not reach automatically for purple/blue gradients, glowing glass cards, pill-shaped everything, generic hero copy, oversized rounded containers, floating blobs, arbitrary charts, emoji as iconography, or a grid of identical cards. These can be used only when the product's context makes them a considered fit.

Avoid template sameness: vary composition and density to suit the content. Use clear alignment, intentional whitespace, readable contrast, and a restrained set of type sizes and colors. Prefer real product language and meaningful imagery or interface details over generic filler. Do not add ornamental UI that weakens scanability or the main task.

## Implement with care

- Build the requested page or flow in the existing framework and style system; use available components and assets where they fit.
- Make the result responsive at narrow and wide viewports. Keep navigation, primary actions, forms, and dense content usable on touch screens and with keyboard focus.
- Use semantic structure, accessible names, visible focus states, and sufficient contrast. Honor reduced-motion preferences when adding nonessential animation.
- Use motion sparingly to clarify state or add feedback. Do not make essential content depend on animation.
- Keep implementation proportional to the task. Do not introduce a new dependency, design system, or broad refactor just to style a single view.

## Review the result

When implementation is part of the request, inspect the rendered UI using the available local preview or browser workflow if one is already available or can be started within the task. Check the main flow, responsive behavior, and obvious visual defects, then correct issues found. If visual inspection is unavailable, review the changed code and state that limitation.

Before finishing, ask:

- Does the interface feel like it belongs to this product and audience?
- Is the primary task immediately apparent, with a useful hierarchy and specific content?
- Are any familiar AI-template flourishes present without a product reason?
- Does it remain coherent and usable at both narrow and wide sizes?

Report what was designed or changed and any meaningful limitation. Do not claim visual verification unless the rendered result was actually inspected.
