# 🖼️ `img`

A lightweight, high-speed CLI tool for uploading, searching, and managing images on cloud CDN storage directly from your terminal.

Designed with **cross-platform local credentials storage** (a user-only `0600` file in your OS config directory with environment variable overrides) and seamless **clipboard integration**.

---

## 🚀 Features

- 🔐 **Cross-Platform Credentials Storage**: API keys are stored locally in a user-only (`0600`) `credentials.json` inside your OS config directory—outside `.env` files and git repos—with full environment variable override support.
- ⚡ **Instant Upload & Clipboard Copy**: Run `img up <file>` to upload to global CDN and immediately paste the URL into Markdown, HTML, or chat.
- 🔍 **Interactive Terminal Fuzzy Finder**: Run `img find` to search past uploads by filename or `#tag`, copy raw/transformed CDN links, or download locally.
- 🎨 **On-The-Fly CDN Transformations**: Generate resized (`-w`, `-h`), compressed (`-q`), or format-converted (`-f webp|avif`) URLs instantly.
- 🧙 **Interactive Onboarding Wizard**: Single command `img init` guides you through setup and validates keys live.

---

## 📦 Installation

### Requirements:
- Node.js `>=22.13.0`

### Global Install via NPM:
```bash
npm install -g @hellogrb/img
```

Or run without installing globally:
```bash
npx @hellogrb/img init
```

### Local Linking (Development):
```bash
git clone https://github.com/assignment-sets/ImgUtil-CLI.git
cd ImgUtil-CLI
npm install
npm link
```

### Optional (Linux Clipboard):
- `xclip` (or a Wayland clipboard tool like `wl-clipboard`) for clipboard integration:
  ```bash
  sudo apt install xclip
  ```

---

## ⚡ Quick Start & Onboarding

Run the onboarding wizard to validate and save your [ImageKit](https://imagekit.io) API credentials locally:

```bash
img init
```

The wizard prompts for your **Public Key**, **URL Endpoint**, and **Private Key** (masked input), validates them live against the ImageKit API, and saves them to your local credentials file (`0600`).

---

## 📖 Command Reference

### 1. Upload Image (`img up`)
Upload an image to cloud CDN and copy the link to your clipboard automatically:

```bash
# Upload a file
img up ./screenshot.png

# Upload with tags for easy searching
img up ./diagram.png -t architecture backend v1

# Upload to a specific cloud folder with custom name
img up ./logo.png -n company_logo.png -f /branding

# Upload and immediately open the CDN link in your browser
img up ./preview.png --open
```

### 2. Interactive Fuzzy Search & Explorer (`img find`)
Launch an interactive fuzzy search in your terminal to search all uploaded assets by name or `#tag`:

```bash
# Search across 100 most recent assets
img find

# Search across your entire cloud library
img find --all
```
Selecting an image gives you instant actions:
- 📋 **Copy Raw CDN URL**
- 🎨 **Copy Transformed CDN URL** (resize width, height, quality, format)
- 💾 **Download locally** (supports `~/Downloads/`, relative paths, and automatic folder creation)
- 🌐 **Open in Browser**
- ℹ️ **View Details & Metadata**
- 🗑️ **Delete Image**

### 3. Fetch / Transform / Download (`img get`)
Download an image locally or generate transformed CDN URLs:

```bash
# Download by filename or ID directly into ~/Downloads/
img get diagram.png -o ~/Downloads/

# Resize width to 800px and compress to quality 80:
img get diagram.png -w 800 -q 80 -o ./thumb.png

# Copy transformed WebP URL to clipboard instead of downloading:
img get diagram.png -w 500 -f webp --copy-url
```

### 4. List Recent Uploads (`img ls`)
Display a clean table of recent uploads in your terminal with full clickable CDN URLs:

```bash
# List recent 20 images
img ls

# List recent 50 images filtered by tag
img ls -l 50 -t architecture

# List all cloud images
img ls -a

# Export as JSON for scripting
img ls --json
```

### 5. Delete an Image (`img del`)
Permanently remove an asset from cloud storage:

```bash
img del diagram.png
img del 65123456789abcdef0123456 -y
```

### 6. Authentication & Status (`img auth`)
```bash
# Check current credential storage status and test connection
img auth status

# Re-authenticate or update keys
img auth login

# Clear saved credentials
img auth logout
```

---

## 🔒 Security & Architecture

1. **Local Credentials File (`0600`)**: Credentials are saved in `~/.config/img/credentials.json` (Linux/macOS, or `$XDG_CONFIG_HOME/img/credentials.json`) or `%APPDATA%\img\credentials.json` (Windows), inside a `0700` directory with `0600` file permissions on POSIX (similar to AWS CLI / `npm`). Never written to project `.env` files or git repositories.
2. **Environment Variable Override**: `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, and `IMAGEKIT_URL_ENDPOINT` (or `IMG_*` aliases) override the saved credentials file. Ideal for CI/CD, Docker, or shared machines.
3. **Preferences**: Non-sensitive settings (such as `autoCopy`) are saved in `config.json` in the same directory.

---

## 🧪 Testing

Run the test suite using Vitest:

```bash
npm test
```

---

## 📄 License

MIT
