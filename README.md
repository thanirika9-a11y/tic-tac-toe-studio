# Tic Tac Toe Studio

A responsive Tic Tac Toe web application featuring user authentication (Sign In / Create Account), a Play Arena (Single Player vs AI & 2-Player Local), and persistent Match History.

## Features

- **Authentication & Validation**
  - Sign In and Create Account tabs with client-side validation (email format, password length `6+` characters with at least 1 number on registration, password confirmation, and duplicate email checks).
  - Show/hide password toggle and session persistence (`localStorage` / `sessionStorage`).
  - One-click **Use Demo Account** (`demo@tictactoe.dev` / `Password1`).
- **Play Arena**
  - **Single Player vs AI** with 3 difficulty levels:
    - **Easy:** Random selection from available empty cells.
    - **Smart (Tactical):** Plays winning moves, blocks opponent wins, prefers center, and falls back to random empty cells.
    - **Unbeatable (Minimax):** Evaluates all future board states recursively.
  - **2-Player Local (Pass & Play)** with customizable Player O name.
  - Enforced game rules: turn alternation (`X` opens), occupied-cell lock, automatic board lock on win or draw, winning line highlighting, and session scoreboard.
- **Match History**
  - Stores completed rounds per user in `localStorage` with date/time, mode, opponent, result (`Win` / `Loss` / `Draw`), and move count, plus a Clear History option.
- **Responsive Design**
  - Clean light slate-and-mint UI (`styles.css`) that adapts across desktop, tablet, and mobile viewports with a collapsible sidebar drawer.

## Project Structure

```text
tic-tac-toe-app/
├── .vscode/
│   ├── launch.json    # Edge/Chrome launch configs (F5)
│   └── tasks.json     # Local Python HTTP server task
├── app.js             # Auth, dashboard navigation, game logic, AI & storage
├── index.html         # Auth view, Play Arena, and Match History markup
├── styles.css         # Responsive light theme styles
└── README.md
```

## Getting Started

### Option 1: Run with Python HTTP Server

```bash
python -m http.server 4173
```

Then open [http://127.0.0.1:4173](http://127.0.0.1:4173) in your browser.

### Option 2: Run in VS Code

1. Open the folder in VS Code.
2. Press `F5` and choose **Launch Tic Tac Toe (Edge)** or **Launch Tic Tac Toe (Chrome)** (automatically starts the local server on port `4173`).

## Demo Account

- **Email:** `demo@tictactoe.dev`
- **Password:** `Password1`
