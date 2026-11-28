<div align="center">

# 🍊 Zestwell — Citrus Season
### *An Immersive 3D Curved Gallery Passage & Art-Print Shop*

[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=FFD62E)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Motion](https://img.shields.io/badge/Motion-F08?style=for-the-badge&logo=framer&logoColor=white)](https://motion.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

<br />

A first-person **3D curved gallery passage** and fine-art print shop rendered in WebGL with **Three.js**. Visitors can walk along a sunlit cream-and-butter ring corridor lined with framed gouache editions on both walls, glide up to inspect any artwork, open product views with seamless transitions, customize frames and sizes, and manage their collection in an interactive shopping bag.

---

</div>

## ✨ Key Highlights

- **🏛️ 3D Curved Ring Architecture**: Outer concave wall (36 framed prints) and inner convex pillar (24 framed prints) with procedural wall/floor gradients, warm atmospheric halos, soft wall shadows, and gold frames (`#D3AA72`).
- **🖼️ Single-Sheet UV Texture Mapping**: Loads the master 1744 × 2336 portrait print sheet only once with `crossOrigin="anonymous"` and dynamically crops all 9 editions in WebGL via UV offsets/repeats and in the DOM via background cropping.
- **🚶 Fluid First-Person Locomotion**: Exponentially smoothed wheel, touch-drag, and keyboard movement (`tau = 0.36s`) combined with a 0.95s component-eased focus glide and cursor-tracking target pills.
- **🛍️ Complete Print Shop Experience**: Interactive option selectors (Paper finish, Dimensions, Hand-signature, Custom frames), live currency conversions (`USD`, `EUR`, `GBP`), room mockups, quick search (`⌘K`), bookmarks, and an animated sliding bag drawer.
- **♿ Inclusive & Responsive**: Custom scaling units (`--u`, `--w`), adaptive layouts for mobile, landscape, and desktop, strict touch target minimums (`>= 24px`), font floors (`>= 11px`), and full `prefers-reduced-motion` compliance.

---

## 🛠️ Tech Stack & Architecture

| Technology | Badge / Icon | Role in Project & Implementation Details |
| :--- | :---: | :--- |
| **React 19** | <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/react/react-original.svg" alt="React" width="36" height="36" /> | **Core UI & State Architecture**<br>Drives the reactive application shell, managing seamless view state transitions (`gallery`, `page`, `list`), cart drawer items, bookmark management, option configurators, and modal lifecycles without full page reloads. |
| **Three.js** | <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/threejs/threejs-original.svg" alt="Three.js" width="36" height="36" /> | **3D WebGL Scene & Camera Engine**<br>Constructs the circular passage geometry, procedural material shaders, ambient and point lighting, custom frame meshes, canvas placards with Newsreader/DM Mono typography, and raycast interaction detection. |
| **TypeScript** | <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/typescript/typescript-original.svg" alt="TypeScript" width="36" height="36" /> | **Strict Type Safety & Data Models**<br>Provides end-to-end type definitions for crop boundaries (`CropBox`), print editions, shopping bag lines, currency rates, camera coordinate vectors, and WebGL animation parameters. |
| **Vite** | <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/vitejs/vitejs-original.svg" alt="Vite" width="36" height="36" /> | **Build Tool & Development Server**<br>Delivers instantaneous Hot Module Replacement (HMR) during development, efficient ES module serving, optimized production bundling, and automated static asset copy pipelines. |
| **Tailwind CSS v4** | <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/tailwindcss/tailwindcss-original.svg" alt="Tailwind CSS" width="36" height="36" /> | **Modern Utility Styling & Design System**<br>Powers the editorial aesthetic using high-precision typography, custom color palettes (`#D3AA72`, warm cream, deep charcoal), responsive layouts, and container query adaptations. |
| **Motion** | <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/framer/framer-original.svg" alt="Motion" width="36" height="36" /> | **Micro-interactions & Page Transitions**<br>Orchestrates smooth spring-based drawer slide-outs, accordion expansions, hover states, floating badges, and Web Animations API flyer effects when transitioning from the 3D gallery to product detail. |
| **Lucide React** | <img src="https://lucide.dev/logo.light.svg" alt="Lucide" width="36" height="36" /> | **Iconography System**<br>Provides crisp, accessible vector icons for shopping bag indicators, navigation controls, search magnifying glasses, and interactive indicators. |
| **HTML5 Canvas / WebGL** | <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/html5/html5-original.svg" alt="HTML5 Canvas" width="36" height="36" /> | **Dynamic Artwork Slicing & Rendering**<br>Calculates coordinate matrices and UV bounding boxes to render individual print segments from a single high-resolution texture map with zero texture re-fetches. |

---

## 🎨 Gallery Passage Experience

```
                   [ Convex Inner Pillar - 24 Editions ]
                             ╭─────────────╮
       <-- Walking Path ---> │  3D Corrid. │ <--- Walking Path --->
                             ╰─────────────╯
                   [ Concave Outer Wall - 36 Editions ]
```

### 1. Spatial WebGL Architecture
- **Dual Wall System**: The ring passage is divided into an outer concave boundary populated with 36 framed works and an inner cylindrical pillar holding 24 framed prints.
- **Smooth Locomotion**: Uses damping friction to simulate natural weight and walking momentum. Smoothly glides the camera directly in front of whichever art piece the user hovers or clicks.
- **Lighting & Ambiance**: Subtle procedural wall washes, floor sheen, and soft frame drop-shadows simulate a warm, sun-drenched gallery space.

### 2. Print Configuration & Shop
- **Format Options**: Select between Fine Art Smooth (Matte) and Textured Cotton Rag papers.
- **Sizes**: Standard A4, Medium A3, and Collector A2 options with instant dimension feedback.
- **Custom Framing**: Natural Oak, Matte White, Deep Walnut, or Unframed options with dynamic visual previews.
- **Collector Tools**: Bookmarking system, "View in Room" perspective scale, instant search modal (`⌘K`), and multi-currency conversion (`USD`, `EUR`, `GBP`).

---

## 📂 Project Structure

```text
├── index.html              # HTML entry point with font preloads
├── vite.config.ts          # Vite build configuration with Tailwind v4 & asset pipeline
├── tsconfig.json           # TypeScript configuration
├── package.json            # Project dependencies and scripts
└── src/
    ├── main.tsx            # Application bootstrapping
    ├── App.tsx             # Root component: view orchestration & modal state
    ├── index.css           # Global typography, color tokens, and layout floors
    ├── components/
    │   ├── BagDrawer.tsx   # Slide-out shopping bag drawer with order summary
    │   ├── Icons.tsx       # Vector icon wrappers (Lucide & custom SVG)
    │   ├── ListView.tsx    # Clean catalog list alternate view mode
    │   ├── PrintCrop.tsx   # Dynamic DOM-based UV crop coordinate renderer
    │   ├── PrintPage.tsx   # Detailed product view with option selectors
    │   └── UtilityModals.tsx # Search (⌘K), Room Preview, and Story modals
    ├── data/
    │   └── prints.ts       # Artwork metadata, UV coordinates, and options
    └── gallery/
        └── GalleryScene.ts # Three.js WebGL passage setup, animation & camera controller
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (version 20 or higher recommended)
- [npm](https://www.npmjs.com/) or [Bun](https://bun.sh/)

### 1. Clone the Repository

```bash
git clone https://github.com/Kishan-shah12/citrus-season-3d-gallery.git
cd citrus-season-3d-gallery
```

### 2. Install Dependencies

Using npm:
```bash
npm install
```

Or using Bun:
```bash
bun install
```

### 3. Start the Development Server

```bash
npm run dev
```

Visit `http://localhost:3000` in your browser to view the interactive gallery.

### 4. Build for Production

```bash
npm run build
```

The optimized static production bundle will be generated in the `dist/` directory.

---

## 🛡️ Performance & Security

- **Single Asset Loading**: All 9 collection editions are cropped dynamically on the fly from a single texture atlas, drastically reducing HTTP overhead and memory consumption.
- **Zero Secrets in Client**: The client application contains no hardcoded credentials or private tokens.
- **Sanitized Presentation**: Clean React JSX rendering guarantees safe DOM construction without risky raw HTML injection.
- **Accessibility & Motion Preferences**: Automatically detects system `prefers-reduced-motion` settings to replace continuous camera glides with instant, accessible focus changes.

---

## 👨‍💻 Author & Founder

**Kishan Sah**  
*Author & Founder*  
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/kishan-sah-b97a73315/)

---

## 📄 License & Copyright

**Copyright © 2026 Kishan Sah. All rights reserved.**

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for full details. Any use, reproduction, or distribution of this software must retain the original copyright notice and license terms attributed to **Kishan Sah**.

---

<div align="center">
  <sub>Crafted for Zestwell's Citrus Season Collection. Built with React, Three.js, and modern WebGL.</sub>
</div>
