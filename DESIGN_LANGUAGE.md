# Design Language

This document defines the design system and visual guidelines for the application.

## Design Philosophy

The language of the experience should be intuitive, slick, and minimalist. Smooth and slick motion is critical to the experience due to the fact the UI of the workspace can mould and adjust to meet the needs of the user/team.

### Design Inspiration

Look to these products for visual and interaction inspiration:
- **Attio**: Modern UI patterns and interactions
- **ChatGPT**: Conversational interface, minimalism, progressive disclosure
- **V7**: Clean visual design
- **Miro**: Canvas interactions, real-time collaboration, workspace flexibility

### Component Libraries

- **ShadCN**: Should always be used to provide componentary, where possible
- **Radix UI**: For accessible, unstyled primitives
- **Liveblocks**: For complex collaborative artifacts (canvas, real-time features)

## Color Palette

### Background Colors

- **Application Background**: `#fafcfc`
  - The overall background color for the entire application
  - Applied to the root body element

## Components

### Containers

Containers are the primary surface elements used throughout the application. They provide structure and visual hierarchy.

#### Container Styling Rules

- **Border Radius**: `24px`
  - All containers must have rounded corners with a 24px radius
  
- **Background**: `white` (`#ffffff`)
  - Containers use a white background to create contrast against the application background
  
- **Shadow**: Multi-layer shadow with inner glow and soft shadows
  - Containers use a sophisticated multi-layer shadow system for depth and separation
  - Includes inner glow, shadow ring, and multiple soft shadow layers
  
- **Border**: `none`
  - Containers must not have visible borders
  - Rely on shadow and background contrast for visual separation

#### CSS Implementation Example

```css
.container {
  border-radius: 24px;
  background: white;
  box-shadow: inset 0 0 0.5px 1px hsla(0, 0%, 100%, 0.075),
              0 0 0 1px hsla(0, 0%, 0%, 0.05),
              0 0.3px 0.4px hsla(0, 0%, 0%, 0.02),
              0 0.9px 1.5px hsla(0, 0%, 0%, 0.045),
              0 3.5px 6px hsla(0, 0%, 0%, 0.09);
  border: none;
}
```

#### Tailwind CSS Implementation Example

```tsx
<div className="rounded-[24px] bg-white shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.05),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.045),0_3.5px_6px_hsla(0,0%,0%,0.09)] border-none">
  {/* Container content */}
</div>
```

## Usage Guidelines

- All container components should follow these styling rules consistently
- The 24px border radius creates a modern, friendly appearance
- The white background ensures containers stand out against the `#fafcfc` application background
- The multi-layer shadow system provides sophisticated depth and visual separation
- Avoid adding borders to containers as they conflict with the clean, modern aesthetic

## Motion & Animation

Smooth and slick motion is critical to the experience. The UI should feel fluid and responsive as it adapts to user needs.

### Principles

- **Purposeful**: Animations should guide attention and provide feedback
- **Subtle**: Avoid jarring or distracting movements
- **Consistent**: Use consistent timing and easing across the application
- **Performance**: Ensure animations don't impact perceived performance

## Common Patterns

- Always use the design language (24px radius, white containers, shadows)
- Use ShadCN components where possible
- Rely on shadow and background contrast for visual separation (no borders)
- Maintain a clean, minimalist, modern aesthetic throughout
