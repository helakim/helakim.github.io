# Kyung Tae Kim — Portfolio (Dark Tech)

## Structure

```
site-local/
├── index.html                    # Page (Home · About · Projects · Skills · Contact)
├── README.md
└── assets/
    ├── css/style.css             # Dark/light themes, layout
    ├── js/main.js                # Theme toggle, photo load-failure handling, 2×3 project grid
    └── images/
        └── default-background.jpg   # Main (hero) background photo
```

## Viewing locally

You can open `index.html` by double-clicking it in your browser.
To view it with a local server, run this in the folder:

```bash
cd site-local
python3 -m http.server 8000
# → http://localhost:8000
```

## Common changes

| What to change | Where |
|:--|:--|
| Background photo | Replace `assets/images/default-background.jpg` (same file name) |
| Darkness over the photo | `style.css` → `--scrim` (separately for dark and light) |
| Accent colours | `style.css` → `--accent`, `--accent-2` |
| About paragraph · tags | `index.html` → `#about` |
| Skills cards | `<article class="skill">` inside `#skills` in `index.html` |
| Project cards (title, video/image) | `main.js` → `const projects = [...]`; files in `assets/images/projects/` (looping MP4 + JPG poster) |
| Default theme | `<html data-theme="dark">` on the first line of `index.html` |

## Deploying to GitHub Pages

1. Copy the contents of this folder to the root of the `helakim.github.io` repository.
2. To keep using Hugo, put these files under `static/`; to publish only these static files instead of Hugo,
   set the repository's Settings › Pages › Source to "Deploy from a branch" / `main` / `/ (root)`.
