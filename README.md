# Apache Log Analyzer — DFIR Tool

A React-based forensic web tool for analyzing Apache access logs exported to CSV.  
Detects SQLi, XSS, LFI/RFI, RCE, Path Traversal, Scanners, Brute Force, and Info Disclosure.  
Fully client-side — no data leaves your browser.

## Features

- **8 attack categories** with 40+ detection patterns
- **Multi-layer URL decoding** (handles double/triple encoding)
- **Attack timeline** with per-hour density heatmap
- **Top attacker** ranking by IP and User-Agent
- **100% client-side** — logs never leave your machine
- Supports KAPE / XAMPP Apache log CSV format

## Quick Start — Docker Compose (recommended)

```bash
# Clone or copy the project folder
cd apache-log-analyzer

# Build & run (port 8080)
docker compose up -d --build

# Open browser
open http://localhost:8080
```

To stop:
```bash
docker compose down
```

## Docker only (no compose)

```bash
# Build image
docker build -t apache-log-analyzer .

# Run container
docker run -d -p 8080:80 --name apache-log-analyzer --restart unless-stopped apache-log-analyzer

# Open browser
open http://localhost:8080
```

## Local Development (Node.js required)

```bash
npm install
npm run dev
# → http://localhost:5173
```

## Build for production (static files)

```bash
npm run build
# Output in ./dist/
```

## CSV Format

The tool expects a CSV with at least these columns (case-sensitive):

| Column | Description |
|--------|-------------|
| `Request` | HTTP request line (e.g. `GET /path HTTP/1.1`) |
| `DateTime` | Timestamp |
| `RemoteHostName` | Client IP or hostname |
| `StatusCode` | HTTP status code |
| `User-Agent` | Browser/tool user agent string |
| `LogRow` | Row number (optional) |
| `BytesSent` | Bytes sent (optional) |
| `Referer` | HTTP referer (optional) |

Compatible with KAPE TargetKape Apache log exports.

## Attack Detection Categories

| Category | Severity | Examples |
|----------|----------|---------|
| SQL Injection | Critical | UNION SELECT, sleep(), information_schema |
| LFI / RFI | Critical | ../etc/passwd, php://filter, remote includes |
| RCE | Critical | Shell commands, system(), shell_exec() |
| XSS | High | &lt;script&gt;, onerror=, javascript: |
| Path Traversal | High | ../ sequences, /etc/, /var/ access |
| Scanner | Medium | Nikto, sqlmap, dirbuster, .git exposure |
| Brute Force | Medium | Repeated login endpoint hits |
| Info Disclosure | Low | .bak files, phpinfo, server-status |

## Project Structure

```
apache-log-analyzer/
├── src/
│   ├── App.jsx               # Root component
│   ├── App.css               # Global CSS variables
│   ├── main.jsx              # React entry point
│   ├── components/
│   │   ├── DropZone.jsx      # File upload screen
│   │   ├── Dashboard.jsx     # Tab layout
│   │   ├── Overview.jsx      # Stats + timeline
│   │   ├── LogTable.jsx      # Filterable log table
│   │   └── Attackers.jsx     # Top IP/UA ranking
│   └── utils/
│       ├── attackRules.js    # Detection patterns
│       └── parser.js         # CSV parser + URL decoder
├── public/
│   └── favicon.svg
├── index.html
├── vite.config.js
├── package.json
├── Dockerfile                # Multi-stage: build + nginx
├── docker-compose.yml
├── nginx.conf                # SPA routing config
└── .dockerignore
```
