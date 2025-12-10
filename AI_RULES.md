# AI Application Development Rules

This document outlines the technical stack and guidelines for developing the AI-powered workspace application.

## Tech Stack Overview

*   **Frontend Framework:** React (with TypeScript) for building interactive user interfaces.
*   **Build Tool:** Vite for a fast development experience and optimized builds.
*   **Styling:** Tailwind CSS for utility-first, responsive, and consistent UI design.
*   **UI Components:** Shadcn/ui and Radix UI are available and preferred for pre-built, accessible components.
*   **Icons:** Lucide React for a comprehensive set of customizable SVG icons.
*   **AI Core:** Google Gemini API (`@google/genai`) for advanced multimodal AI capabilities.
*   **Local AI Inference:** Support for Ollama, LM Studio, and OpenRouter for flexible model deployment.
*   **Speech & Voice:** Custom `voiceService.ts` for integrated speech recognition and text-to-speech functionalities.
*   **External Integrations:** Custom `integrationService.ts` for managing connections to third-party services (e.g., Google Calendar, Gmail, GitHub).
*   **State Management & Routing:** React's built-in state management for application data and conditional rendering for view navigation.

## Library Usage Guidelines

To maintain consistency and efficiency, please adhere to the following guidelines when choosing libraries and tools:

*   **UI Development:**
    *   Always use **React** for creating components.
    *   Prioritize **Shadcn/ui** and **Radix UI** components where available to ensure consistency and accessibility. Create new components only if existing ones don't meet requirements.
*   **Styling:**
    *   Use **Tailwind CSS** exclusively for all styling. Avoid inline styles or custom CSS files unless absolutely necessary for specific overrides.
*   **Icons:**
    *   All icons should be sourced from **Lucide React**.
*   **AI Integration:**
    *   For cloud-based AI, use the **Google Gemini API (`@google/genai`)**.
    *   For local or alternative cloud AI, leverage the existing `services/geminiService.ts` which orchestrates calls to **Ollama**, **LM Studio**, or **OpenRouter**. Do not implement new direct API calls to these services outside of `geminiService.ts`.
*   **Speech & Voice:**
    *   Utilize the `services/voiceService.ts` for all speech recognition and text-to-speech features.
*   **External Service Integrations:**
    *   Manage all external service connections and actions through the `services/integrationService.ts`.
*   **Routing:**
    *   Currently, navigation is handled via React state and conditional rendering within `App.tsx`. Maintain this pattern for internal view switching. If a more complex routing solution is explicitly required in the future, `react-router-dom` would be the designated library.
*   **Type Safety:**
    *   Always use **TypeScript** for new files and components to ensure type safety and improve code maintainability.