# AlgoFlow

**ACM Algorithm Visualization & Presentation Tool**

A modern, Markdown-based presentation tool designed for algorithm visualization, built with Vue 3, TypeScript, and Canvas API.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Vue 3](https://img.shields.io/badge/Vue-3.x-4FC08D?logo=vue.js)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript)](https://www.typescriptlang.org/)

---

## ✨ Features

### 📝 Markdown-Based Presentations
- Write presentations in pure Markdown
- Automatic slide splitting with `---`
- Frontmatter support for per-slide configuration
- Syntax highlighting with Shiki

### 🎨 Visualization Components
- **ArrayViz** - Array visualization with animation steps
- **TreeViz** - Binary tree and n-ary tree visualization
- **GraphViz** - Graph visualization with force-directed layout
- Use `algoflow` code blocks for clean syntax

### 🎬 Animation System
- Step-by-step algorithm animation
- Highlight, swap, move, and complete actions
- Configurable duration and easing
- Play/pause/seek controls

### 🖌️ Presentation Tools
- **Drawing Mode** - Draw on slides with multiple colors and brush sizes
- **Eraser** - Erase drawings with adjustable size
- **Laser Pointer** - Highlight areas during presentation
- **Speaker Notes** - Add private notes visible only in presenter mode

### 📺 Presenter Mode
- Dual-screen support for presenters
- Slide preview with next slide
- Timer and elapsed time tracking
- Synchronized slide navigation across windows

### 📤 Export Options
- Export to PDF
- Export to PNG images
- Visualization blocks automatically hidden in exports

### ⌨️ Keyboard Shortcuts
| Key | Action |
|-----|--------|
| `→` / `Space` | Next slide / Next animation step |
| `←` | Previous slide |
| `F` | Toggle fullscreen |
| `D` | Toggle drawing mode |
| `L` | Toggle laser pointer |
| `S` | Toggle speaker notes |
| `P` | Open presenter mode |
| `G` | Toggle thumbnail navigation |
| `shift + /` | Show keyboard hints |
| `Esc` | Close overlays |

---

## 🚀 Quick Start

### Installation

```bash
# Clone the repository
git clone https://github.com/AlanAkillove/AlgoFlow.git
cd AlgoFlow

# Install dependencies and build all packages (including the CLI)
pnpm install
pnpm build
```

> The CLI is not published to npm. After `pnpm install` and `pnpm build`, run it from the repository root with `pnpm exec algoflow ...`.

### Create Your First Presentation

```bash
# Create a markdown file
echo "# Hello AlgoFlow\n\nWelcome to algorithm visualization!" > slides/my-presentation.md

# Start the dev server
pnpm exec algoflow slides/my-presentation.md
```

---

## 📖 Usage

### Basic Markdown Syntax

```markdown
---
title: My Presentation
layout: center
---

# Welcome to AlgoFlow

A modern algorithm visualization tool

---

## Features

- Markdown-based slides
- Algorithm visualization
- Export to PDF

---

# Thank You!

Questions?
```

### Visualization with `algoflow` Code Blocks

Use the `algoflow` code block syntax for clean, standard Markdown:

````markdown
```algoflow
{
  "type": "array",
  "data": [5, 2, 8, 1, 9],
  "steps": [
    { "action": "highlight", "target": [0, 1], "duration": 400 },
    { "action": "swap", "target": [0, 1], "duration": 500 },
    { "action": "complete", "target": [0, 1, 2, 3, 4], "duration": 600 }
  ]
}
```
````

### Visualization Types

| Type | Component | Description |
|------|-----------|-------------|
| `array` | ArrayViz | Array visualization with bars |
| `tree` | TreeViz | Binary/n-ary tree visualization |
| `graph` | GraphViz | Graph with force-directed layout |
| `stack` | StackViz | Stack visualization with push/pop/peek |
| `queue` | QueueViz | Queue visualization with enqueue/dequeue |
| `heap` | HeapViz | Binary heap visualization |
| `bst` | BSTViz | Binary search tree visualization |
| `sorting` | SortingViz | Sorting algorithm visualization |

### Animation Actions

| Action | Target | Description |
|--------|--------|-------------|
| `highlight` | `[index]` or `[i, j]` | Highlight element(s) |
| `unhighlight` | `[index]` or `[i, j]` | Remove highlight |
| `swap` | `[i, j]` | Swap two elements |
| `setValue` | `[index]` | Change element value |
| `complete` | `[indices]` | Mark as sorted/complete |
| `focus` | `[index]` | Focus/zoom on element |

### Speaker Notes

Add speaker notes using HTML comments:

```markdown
## Algorithm Complexity

Time complexity: O(n²)

<!-- notes: Explain why bubble sort is O(n²) in worst case. Mention that it's not practical for large datasets. -->
```

### v-click Animations

Reveal content step by step:

```markdown
## Algorithm Steps

<v-click />

1. Compare adjacent elements

<v-click />

2. Swap if in wrong order

<v-click />

3. Repeat until sorted
```

---

## 🔧 CLI Commands

The CLI is not published to npm. Run it from the repository root after `pnpm build`:

```bash
# Start dev server (main command, or `dev` / `serve` / `s`)
pnpm exec algoflow <file>
pnpm exec algoflow dev <file>

# Start the built-in demo presentation (`demo` / `d`)
pnpm exec algoflow demo

# Build a static presentation bundle (HTML + assets + Markdown) (`build` / `b`)
pnpm exec algoflow build <file> -o dist

# Export to PDF (`export` / `e`)
# Requires: the dev server is already running (default port 3000, change with -p)
# and Playwright Chromium is installed (pnpm exec playwright install chromium)
pnpm exec algoflow export <file> -f pdf -o export -p 3000

# Export to PNG images (same prerequisites as PDF export)
pnpm exec algoflow export <file> -f png -o export -p 3000

# Validate animation JSON against the schema
pnpm exec algoflow validate <file>

# Preview animation JSON in a browser
pnpm exec algoflow preview <file>

# Embed animation JSON into a Markdown file
pnpm exec algoflow embed -m <md-file> -a <animation-json> [-t '<ArrayViz />'] [-o <output>]

# Execute a JavaScript or Python script to generate animation JSON (`exec` / `x`)
pnpm exec algoflow exec <script.js|script.py> [-o animation.json]
pnpm exec algoflow exec --template bubble -o bubble.js
```

- `build` writes `index.html`, hashed `assets/`, and the slide Markdown into the output directory. Serve that directory with any static file server and open `index.html`.
- `export` drives a headless browser against the running dev server, so start the dev server in another terminal first (e.g. `pnpm exec algoflow dev <file> -p 3000`) and install the browser once with `pnpm exec playwright install chromium`. Every slide is exported to its own file (`slide-01.pdf` / `slide-01.png`, ...).

### CLI Options

| Option | Description |
|--------|-------------|
| `-p, --port <port>` | Server port (default: 3000) |
| `-o, --output <dir>` | Output directory (`build`, `export`) or output file (`exec`, `embed`) |
| `-f, --format <format>` | Export format (pdf/png) |
| `--base <path>` | Base path for URLs in `build` output (default: `./`) |
| `--no-open` | Don't open browser automatically |

---

## 🏗️ Project Structure

```
algoflow/
├── packages/
│   ├── core/           # Markdown parsing, rendering, theming
│   ├── animation/      # AnimationPlayer, Canvas renderer
│   ├── visualizations/ # ArrayViz, TreeViz, GraphViz, StackViz, QueueViz, HeapViz, BSTViz, SortingViz
│   ├── effects/        # Typewriter and other effects
│   └── cli/            # CLI commands
├── src/
│   ├── components/     # Vue components
│   ├── App.vue         # Main application
│   └── main.ts         # Entry point
├── slides/
│   └── examples/       # Example presentations
└── package.json
```

---

## 🎨 Theming

AlgoFlow uses CSS variables for theming:

```css
:root {
  --af-primary: #3b82f6;
  --af-secondary: #8b5cf6;
  --af-success: #22c55e;
  --af-warning: #f59e0b;
  --af-error: #ef4444;
}
```

---

## 🛠️ Development

```bash
# Install dependencies
pnpm install

# Start development
pnpm dev

# Build all packages
pnpm build

# Run linting
pnpm lint

# Run tests
pnpm test
```

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Commit Convention

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes
- `refactor`: Code refactoring
- `test`: Adding/updating tests
- `chore`: Build process or tooling changes

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [Slidev](https://sli.dev/) - Inspiration for the presentation features
- [Vue.js](https://vuejs.org/) - The progressive JavaScript framework
- [Shiki](https://shiki.style/) - Syntax highlighter
- [Anime.js](https://animejs.com/) - Animation engine
- [D3.js](https://d3js.org/) - Layout algorithms
