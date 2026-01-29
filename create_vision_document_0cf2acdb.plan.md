---
name: Create Vision Document
overview: Create a comprehensive markdown file that describes the vision for transforming this project into a new AI-powered collaboration tool with multiple surface types, macro layouts, and persistent chat windows.
todos:
  - id: create-vision-doc
    content: Create VISION.md file with comprehensive description of the AI collaboration tool vision
    status: completed
isProject: false
---

# Plan: Create Vision Document for AI Collaboration Tool

## Overview

Create a new markdown file (e.g., `VISION.md` or `PRODUCT_VISION.md`) that comprehensively describes the application vision. This document will serve as context for future development work.

## Document Structure

The document should include:

1. **Introduction & Overview**

- High-level description of the collaboration tool
- Core value proposition
- AI chat as the central interface

2. **Architecture & Protocol**

- AG-UI protocol as the foundation
- How AI agents compose user experiences
- Protocol-based communication flow

3. **Surface Types**

- **Canvas Surface**: For visual/diagramming work
- **Document Editing Surface**: For text/document creation and editing
- **Dashboard Surface**: For data visualization and monitoring
- **Data Table Surface**: For structured data manipulation

4. **Layout System**

- Inline rendering (surfaces embedded in chat flow)
- Docked surfaces (macro layout system)
- User-configurable layouts
- Layout persistence

5. **Persistence Model**

- Chat window persistence (conversation history)
- Surface configuration persistence
- Surface creation/editing state persistence
- Multi-window support

6. **Technical Foundation**

- Current tech stack (React, Supabase, LangGraph, AG-UI)
- How existing components relate to the vision
- Integration points

## File Location

Create the file at the root level: `/Users/mark.boyes-smith/blank/VISION.md`

## Key Points to Emphasize

- AI chat is the central hub, not just a feature
- Surfaces are dynamically composed by AI agents via AG-UI protocol
- Flexible layout system supports both inline and docked modes
- Full persistence ensures continuity across sessions
- Multi-surface collaboration within single chat windows

The document should be detailed enough to guide architectural decisions while remaining accessible to both technical and non-technical stakeholders.