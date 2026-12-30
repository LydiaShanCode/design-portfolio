# Portfolio 2026

A modern design portfolio website for Lydia, featuring water ripple effects, animated koi fish, custom cursor, dynamic title animations, bento box project grid, and an easily updatable activity log.

## Features

- **Water Ripple Effects**: Interactive canvas-based water ripples on cursor movement and clicks
- **Custom Cursor**: Smooth elastic-motion cursor with hover effects
- **Animated Koi Fish**: Two ASCII art koi fish swimming in a circular pattern
- **Dynamic Title**: Animated title that cycles through different verbs (designing, building, deploying, drawing, performing on stage)
- **Bento Box Projects Grid**: Responsive grid layout for project showcase
- **Activity Log**: Easily updatable JSON-based activity feed

## Tech Stack

- React + Vite
- Tailwind CSS
- JavaScript
- Canvas API (for water effects)

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Updating Activity Log

The activity log is stored in `src/data/activity-log.json`. You can easily update it using:

1. **GitHub Mobile App**: Edit the JSON file directly from your phone
2. **Any text editor**: The JSON structure is simple and straightforward

Example entry:
```json
{
  "date": "2024-01-15",
  "title": "Shipped new feature",
  "description": "Just launched a new design system component",
  "links": [
    {
      "text": "Twitter",
      "url": "https://twitter.com/example"
    }
  ]
}
```

## Adding a Blog Post

```bash
npm run blog:new "Your post title"
```

This copies `src/assets/blog/_post-template.md` to `src/assets/blog/<slug>/post.md` with the title and today's date filled in. The folder name becomes the URL (`/blog/<slug>`). Put images in the same folder.

The blog list, article ticker, image sizing and link preview all come from that one file. The template shows every element the layout styles.

## Project Structure

```
src/
├── components/      # React components
├── styles/          # CSS files (Tailwind + custom)
├── data/            # JSON data files
└── assets/          # Images and other assets
```
