# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Project: Aurum
**Version:** 1.0 — Initial MVP Specification  
**Product type:** Desktop application  
**Platform:** Windows initially  
**Development approach:** AI-assisted / Vibe coding  
**Target development period:** 4–6 weeks  
**Budget:** Zero-cost development using free and open-source tools

---

# 1. Product Overview

### 1.1 Product Vision

Build a modern, minimalist desktop web browser that allows users to browse the internet without depending on a traditional keyboard or mouse.

The browser will use:
- **Voice commands** to replace keyboard interactions.
- **Hand gestures** to replace mouse interactions.
- **Gesture-controlled cursor** as an optional fallback.
- **A minimal full-screen interface** to reduce visual clutter.

The product will use the Chromium browser engine to provide compatibility with ordinary websites.

### 1.2 Core Philosophy

The browser should be:
- Simple.
- Minimalistic.
- Modern.
- Responsive.
- Hands-free by default.
- Lightweight enough to run on ordinary laptops.

This is not an AI browser. No AI chatbot, LLM integration, AI search assistant or AI-generated content is planned.

### 1.3 Problem Statement

Traditional browsers are designed around keyboard and mouse interactions.

This project explores an alternative browsing experience where users can navigate websites, manage tabs, scroll, select content and enter text through natural voice and hand interactions.

---

# 2. Target Users

### Primary users
- Users interested in hands-free computing.
- Users who prefer alternative interaction methods.
- Technology enthusiasts interested in gesture-based interfaces.
- Users who want a minimal browsing environment.

### Initial platform
- Windows 10/11 desktop and laptops.
- Built-in or external webcam.
- Microphone.
- No dedicated GPU required.

---

# 3. Product Scope

## 3.1 Core Features

### A. Chromium-based web browser

The foundation of the application.

Requirements:
- Load actual websites using Chromium.
- Support multiple real browser tabs.
- Navigate between websites.
- Address bar with URL entry and search support.
- Back and forward navigation.
- Page refresh.
- New tab and close tab.
- Browser history.
- Bookmarks.
- Basic download handling.
- Full-screen mode.
- Support ordinary website interactions and navigation.

Implementation:
- Electron.
- Chromium.
- React.
- TypeScript.
- Electron WebContentsView for website rendering.

### B. Minimalist user interface

The interface should prioritize the webpage rather than browser controls.

Requirements:
- Full-screen browsing by default.
- Minimal top navigation area.
- Compact tab indicators.
- Small favicon and page title for each tab.
- Address/search bar accessible when required.
- Temporary visual feedback for gestures.
- Minimal animations and transitions.
- No permanent AI sidebar or unnecessary panels.

The interface should retain conventional browser controls as fallbacks, but keep them visually unobtrusive.

### C. Voice control system

Voice replaces keyboard interaction.

Requirements:
- Microphone input.
- Speech recognition.
- Voice command interpretation.
- Browser action execution.
- Voice-based text entry.
- Listening-state indicator.
- Ability to activate and deactivate voice listening.

Initial voice commands:

| Command | Action |
|---|---|
| Open YouTube | Navigate to YouTube |
| Search for [query] | Search the web |
| Go to [website] | Navigate to URL |
| New tab | Create tab |
| Close tab | Close active tab |
| Next tab | Switch to next tab |
| Previous tab | Switch to previous tab |
| Go back | Navigate backwards |
| Go forward | Navigate forwards |
| Refresh | Reload current page |
| Scroll down | Scroll webpage |
| Scroll up | Scroll webpage |
| Stop listening | Disable voice recognition |
| Type [text] | Enter dictated text |

Additional requirements:
- Support command aliases.
- Distinguish browser commands from text dictation.
- Avoid executing commands from ordinary background conversations.
- Provide visible feedback when a command is recognized.
- Support a configurable wake mechanism or push-to-talk activation.

### D. Hand gesture recognition

Hand gestures replace mouse interaction.

Technology:
- MediaPipe Hand Landmarker.
- Webcam-based hand tracking.
- JavaScript gesture classification.

Initial gesture vocabulary:

| Gesture | Browser action |
|---|---|
| Two fingers moving vertically | Scroll |
| Index finger pointing | Move pointer |
| Index finger + thumb pinch | Click |
| Pinch and hold + movement | Drag |
| Open palm moving upwards | Expand tabs |
| Downward palm movement | Collapse expanded tabs |
| Horizontal hand movement | Navigate tab previews |
| Pinch over preview | Select tab |
| Two-hand pinch/stretch | Zoom |

Requirements:
- Detect hand landmarks.
- Smooth hand movement.
- Reduce accidental activations.
- Support gesture cooldowns.
- Handle temporary hand-tracking loss.
- Provide visual feedback for recognized gestures.
- Allow gestures to be enabled or disabled.

### E. Gesture-controlled cursor

An optional fallback interaction system.

Requirements:
- Index finger controls cursor position.
- Cursor movement should be smooth.
- Pinch performs a left-click.
- Pinch-and-hold performs drag.
- Optional cursor calibration.
- Cursor visibility can be toggled.

This feature is secondary to direct gesture-based browser commands.

### F. Exploding tabs

The signature interaction of the browser.

Purpose:

Allow users to visually navigate multiple open websites without using a conventional tab strip.

Interaction flow:

1. User raises an open palm with fingers spread.
2. The browser detects deliberate upward palm movement.
3. Existing tabs transition into an expanded spatial layout.
4. Each tab is represented by a preview card.
5. Cards display website title, favicon and preview screenshot.
6. Hand movement highlights a card.
7. Pinch selects the highlighted card.
8. The selected website becomes the active full-screen page.
9. A downward palm movement collapses the expanded layout.

Implementation requirements:
- Every preview must correspond to a real browser tab.
- Preview images can initially be cached screenshots.
- Cards must remain synchronized with actual browser tabs.
- Selection must activate the corresponding WebContentsView.
- Animations should be smooth and lightweight.
- Prevent accidental expansion through gesture thresholds and cooldowns.

---

# 4. User Interface Requirements

### 4.1 Main browsing screen

The webpage occupies the majority of the screen.

Visible elements:
- Compact top navigation.
- Tab indicators.
- Active website.
- Optional microphone status.
- Optional gesture status.

### 4.2 Address/search interface

- Hidden or minimized by default.
- Appears when activated.
- Supports voice-based URL entry.
- Supports conventional typing as fallback.
- Disappears after navigation when appropriate.

### 4.3 Expanded tab interface

- Floating preview cards.
- Dark, minimal background.
- Clear active-card highlighting.
- Smooth expansion and collapse animations.
- No unnecessary information.

### 4.4 Visual design

Design direction:
- Premium minimalist aesthetic.
- Dark-first theme.
- Black and neutral grey palette.
- Subtle accent colour.
- Clean typography.
- No excessive gradients, neon effects or decorative elements.

---

# 5. Technical Architecture

### 5.1 Technology stack

| Layer | Technology |
|---|---|
| Desktop framework | Electron |
| Browser engine | Chromium |
| Frontend | React |
| Language | TypeScript |
| Styling | CSS / Tailwind CSS |
| Gesture recognition | MediaPipe |
| Speech recognition | Vosk initially |
| Local database | SQLite |
| Build system | Vite |
| Version control | Git + GitHub |

### 5.2 Application architecture

The application should be divided into independent modules.

**1. Browser engine module**
- Website rendering.
- Tab management.
- Navigation.
- History.
- Bookmarks.
- Downloads.

**2. Gesture engine**
- Webcam management.
- Hand detection.
- Landmark tracking.
- Gesture classification.
- Gesture state management.

**3. Voice engine**
- Microphone management.
- Speech recognition.
- Command parsing.
- Dictation.
- Browser command dispatch.

**4. Browser controller**
- Central action handler.
- Tab switching.
- Scrolling.
- Clicking.
- Navigation.
- Gesture and voice command coordination.

**5. UI module**
- Main browser screen.
- Tab strip.
- Address bar.
- Exploding tabs.
- Cursor overlay.
- Status indicators.

### 5.3 Architectural principle

Voice and gesture systems must not directly manipulate arbitrary webpage internals.

They should communicate with the browser controller through a controlled command interface.

Electron security requirements:
- Context isolation enabled.
- Renderer sandboxing enabled.
- Node.js disabled in remote website contexts.
- Restricted preload APIs.
- Validated IPC communication.
- Controlled navigation and permissions.

---

# 6. Non-Functional Requirements

### Performance
- Run on ordinary laptops.
- No dedicated GPU requirement.
- Maintain responsive website rendering.
- Avoid unnecessary background processing.
- Limit webcam processing overhead.

### Reliability
- Gestures should not trigger accidentally during normal hand movement.
- Voice commands should be interpreted consistently.
- Browser tabs should remain stable during switching.
- Loss of webcam tracking should not crash the application.

### Privacy
- Webcam processing should happen locally.
- Microphone processing should happen locally where supported.
- No continuous video recording.
- No storage of raw voice recordings by default.
- Provide clear microphone and camera indicators.

### Compatibility
- Windows 10/11 initially.
- Standard Chromium-compatible websites.
- Different webcam resolutions and lighting conditions.

---

# 7. Development Roadmap

## Phase 1: Basic browser

Estimated duration: 3–5 days.

Deliverables:
- Electron application.
- React interface.
- Actual Chromium website rendering.
- Multiple tabs.
- Address bar.
- Navigation controls.
- Basic browser history.

Acceptance criteria:
- Open at least five different websites.
- Switch between real tabs.
- Navigate normally.
- Load ordinary websites successfully.

## Phase 2: Minimalist interface

Estimated duration: 2–3 days.

Deliverables:
- Full-screen interface.
- Minimal tab strip.
- Compact address bar.
- Basic animations.
- Dark theme.

Acceptance criteria:
- Website occupies most of the screen.
- Browser controls remain accessible.
- Interface works at common laptop resolutions.

## Phase 3: Voice control

Estimated duration: 3–5 days.

Deliverables:
- Speech recognition.
- Command parser.
- Website navigation.
- Tab commands.
- Dictation.

Acceptance criteria:
- Open websites using voice.
- Create and close tabs.
- Navigate backwards and forwards.
- Dictate text into supported webpage fields.

## Phase 4: Gesture recognition

Estimated duration: 3–5 days.

Deliverables:
- MediaPipe integration.
- Hand landmark detection.
- Gesture classification.
- Scrolling.
- Basic cursor movement.
- Pinch clicking.

Acceptance criteria:
- Scroll without touching the mouse.
- Move the cursor using the index finger.
- Click using pinch.
- Minimize false activations.

## Phase 5: Exploding tabs

Estimated duration: 3–5 days.

Deliverables:
- Palm-lift detection.
- Expanded tab layout.
- Website preview cards.
- Hand-controlled highlighting.
- Pinch-based tab selection.

Acceptance criteria:
- Expand all open tabs through the palm-lift gesture.
- Select any displayed tab.
- Return to normal browsing mode.

## Phase 6: Integration and refinement

Estimated duration: 5–7 days.

Deliverables:
- Voice and gesture integration.
- Performance optimization.
- Error handling.
- Gesture calibration.
- UI refinement.
- Final testing.

---

# 8. MVP Feature Prioritization

### Must have
- Actual Chromium browser.
- Multiple real tabs.
- Full-screen browsing.
- Voice search and navigation.
- Voice-based dictation.
- Gesture scrolling.
- Gesture clicking.
- Gesture-controlled pointer.
- Exploding tabs.

### Should have
- Bookmarks.
- History.
- Downloads.
- Gesture calibration.
- Configurable commands.
- Tab preview screenshots.
- Listening and tracking indicators.

### Could have later
- Two-hand zoom.
- Gesture-based text selection.
- Advanced tab organization.
- Customizable gesture mappings.
- More sophisticated gesture authentication.

### Explicitly out of scope
- AI assistant.
- LLM integration.
- AI search.
- Chatbot.
- Text-to-speech.
- Cloud synchronization.
- Custom Chromium engine.
- Browser password manager.
- Mobile application.

---

# 9. Development Tools and Workflow

### IDE
Visual Studio Code.

### Coding assistants
- GitHub Copilot Free.
- ChatGPT / Codex when free access is available.
- Optional local coding models using Ollama and OpenCode.

### Development workflow
1. Define module requirements.
2. Generate project structure.
3. Implement one module at a time.
4. Test functionality independently.
5. Integrate modules.
6. Test on actual websites.
7. Commit working versions to GitHub.

Avoid generating the entire browser in one prompt. Use small, verifiable development tasks.

---

# 10. Success Metrics

The MVP will be considered successful when:

1. Users can browse ordinary websites without a physical mouse or keyboard for common tasks.
2. Voice can handle navigation, searches and text entry.
3. Gestures can handle scrolling, clicking and tab selection.
4. Exploding tabs works reliably.
5. The application runs on an ordinary laptop without a dedicated GPU.
6. Normal browser functionality remains available.
7. The interface is minimal and responsive.

Suggested testing targets:
- At least 90% successful recognition for frequently used gestures in controlled lighting.
- At least 90% successful execution of supported voice commands in a quiet environment.
- No frequent accidental gesture activations.
- Responsive tab switching and gesture feedback.

These are targets to validate experimentally, not assumed performance guarantees.

---

# 11. Final Product Definition

The final MVP is a full-screen, Chromium-based desktop browser that supports normal web browsing while allowing users to operate it primarily through voice and hand gestures.

It replaces:
- The keyboard with voice.
- The mouse with gestures.
- The traditional crowded browser interface with a minimal browsing environment.

Its defining feature is the ability to expand and navigate open tabs through a natural palm-lifting gesture.

**The goal is not to add more features to a browser. It is to rethink how a person interacts with a browser.**
