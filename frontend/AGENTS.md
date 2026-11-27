# Frontend development
# Repository Guidelines

Whatever action you can do yourself, please do yourself. This includes starting apps and performing verification.


# Project Guidelines — Smartgenerator

## 1. Project Overview

Smartgenerator is a modern, AI-powered e-learning authoring platform inspired by Easygenerator.

The platform enables employees, educators, and subject-matter experts to create engaging digital learning experiences without requiring technical or instructional design expertise.

### Core Product Capabilities
- AI-powered course creation.
- Converting documents and presentations into interactive courses.
- AI-generated training videos.
- Interactive roleplay and coaching simulations.
- Multilingual course translation and localization.
- Course publishing and learning progress tracking.

### Current Scope

This project is currently focused on implementing the authentication and initial onboarding experience.

Required pages:
- Sign Up
- Sign In
- Welcome / Get Started

Do not implement features outside the requested scope unless explicitly instructed.

## 2. Technology Stack

- React
- TypeScript
- Vite
- React Router (if already installed)
- CSS / Tailwind CSS (follow the existing project setup)
- Lucide React for icons (if available)

Do not introduce additional dependencies without a good reason.

Before making architectural decisions, inspect the existing project structure and dependencies.

## 3. Code Quality

- Use TypeScript strictly.
- Avoid using `any`.
- Prefer functional components and React Hooks.
- Use meaningful component, variable, and function names.
- Keep components small, reusable, and focused on a single responsibility.
- Extract reusable UI elements into shared components.
- Separate business logic from presentation where appropriate.
- Avoid unnecessary abstractions and overengineering.
- Avoid code duplication.
- Handle loading, error, and success states.
- Keep code readable and maintainable.

## 4. Project Architecture

Organize the application by feature and responsibility.

Suggested structure:

src/
  assets/
  components/
    common/
    layout/
    forms/
  features/
    auth/
      components/
      pages/
      hooks/
      types/
    onboarding/
      components/
      pages/
  hooks/
  layouts/
  lib/
  routes/
  styles/
  types/
  utils/

This structure is a guideline. Adapt it to the existing project rather than restructuring everything unnecessarily.

Store public frontend images in [public/assets/](public/assets/) and reference them with `/assets/...` URLs. Group page-specific illustrations by page and place shared brand assets in `public/assets/brand/`.

## 5. Design Direction

The application should look like a polished, production-ready SaaS platform.

### Visual Identity
- Modern and minimal.
- Professional but approachable.
- Clean typography and clear visual hierarchy.
- Generous whitespace.
- Consistent spacing and alignment.
- Subtle shadows and borders.
- Smooth, subtle transitions.
- Consistent border radiuses.

### UI Principles
- Prioritize usability and clarity.
- Avoid unnecessary visual clutter.
- Use a consistent color palette.
- Maintain consistent typography throughout the application.
- Provide clear visual feedback for interactive elements.
- Use reusable design tokens for colors, spacing, and typography.
- Avoid excessive gradients, animations, and decorative elements.

### Authentication Pages

Sign Up and Sign In should:
- Have a consistent visual identity.
- Include clear headings and supporting descriptions.
- Have properly labeled form fields.
- Include appropriate input validation.
- Display clear validation and error messages.
- Include password visibility toggles.
- Include loading and disabled button states.
- Provide links between Sign Up and Sign In.
- Have a responsive layout.

### Welcome Page

The welcome page should:
- Greet the user.
- Introduce Smartgenerator briefly.
- Communicate the platform's value proposition.
- Provide a clear primary call to action.
- Maintain the same visual identity as the authentication pages.

## 6. Responsive Design

The application must work properly on:
- Desktop screens.
- Tablets.
- Mobile devices.

Requirements:
- Use responsive layouts.
- Avoid horizontal scrolling.
- Ensure forms remain usable on small screens.
- Maintain appropriate spacing and typography.
- Make interactive elements touch-friendly.

## 7. Accessibility

- Use semantic HTML.
- Associate labels with form inputs.
- Ensure keyboard navigation works.
- Provide visible focus states.
- Use appropriate ARIA attributes when necessary.
- Maintain sufficient color contrast.
- Never rely on color alone to communicate errors.

## 8. React Best Practices

- Avoid unnecessary re-renders.
- Keep state as local as possible.
- Use controlled inputs when appropriate.
- Avoid unnecessary useEffect hooks.
- Use reusable form components when they provide real value.
- Keep routing and navigation organized.
- Avoid prop drilling when a simpler solution exists.

## 9. Implementation Rules

Before implementing a feature:
1. Inspect the existing codebase.
2. Understand the current architecture.
3. Identify reusable components.
4. Follow existing conventions.
5. Implement only what is necessary.

After implementing:
1. Run TypeScript checks.
2. Run the available linting tools.
3. Fix errors introduced by your changes.
4. Verify responsive behavior.
5. Check all navigation links and interactions.

Do not:
- Replace existing configurations unnecessarily.
- Install packages without justification.
- Leave placeholder buttons or non-functional interactions.
- Use fake functionality without clearly identifying it as a prototype.
- Introduce unrelated features.
- Suppress TypeScript errors to make the build pass.

## 10. Development Philosophy

Prioritize:
1. Clean and maintainable code.
2. Excellent UI/UX.
3. Consistency across pages.
4. Accessibility.
5. Responsive behavior.
6. Simplicity over unnecessary complexity.

Always think of Smartgenerator as a real SaaS product, not a disposable UI demo.
