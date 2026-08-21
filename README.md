# The Sound Of It

A shared, mood-based music showcase for you and your team. Anyone with an account can add Spotify links to a category, either an existing one or a brand new one. Songs play right on the page through Spotify's official embed player. The whole page's color shifts to match whichever category is open. The first person to sign up becomes the admin, with a dashboard to see the team and manage passwords.

## Features

- Real accounts: sign up, log in, stay logged in (JWT, no repeated key entry)
- Everyone shares the same list. What you add, your team sees, and vice versa
- Categories are open. Type an existing one or a new one when you add a track, no fixed list
- Each track shows who added it
- Songs play in place using Spotify's official embed (no redirect to Spotify)
- **Admin dashboard** (first person to sign up): see every team member, when they joined, when they last logged in, and a full login activity log with success/fail status and IP address
- **Admin password reset**: if someone forgets their password, the admin sets them a new one directly, no email setup needed
- A living, multi-layered ambient background: three drifting, breathing color blobs per category, plus subtle mouse parallax
- Fully responsive, works on mobile (category bar scrolls horizontally instead of wrapping)

## Tech Stack

- **FastAPI** - backend and API
- **SQLAlchemy** - ORM
- **SQLite** - database
- **bcrypt** - password hashing
- **PyJWT** - session tokens
- **Vanilla HTML, CSS, JS** - frontend, no framework or build step

## Project Structure

```
music-site/
├── app/
│   ├── main.py              FastAPI app entry point
│   ├── database.py          Database connection and session
│   ├── models.py            User, Track, and LoginEvent models
│   ├── schemas.py           Pydantic request/response schemas
│   ├── spotify.py            Spotify link parsing and oEmbed metadata fetch
│   ├── auth.py                Password hashing, JWT logic, admin check
│   ├── utils.py               Category slug normalization
│   ├── routers/
│   │   ├── auth_router.py    Signup, login, login-event logging
│   │   ├── tracks_router.py  Track CRUD and category listing
│   │   └── admin_router.py   Team list, login activity, password reset
│   └── static/
│       ├── index.html        Page markup
│       ├── style.css         Styling and animations
│       └── app.js            Frontend logic
├── requirements.txt
├── .env.example
└── README.md
```

## Getting Started

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

### 2. Set your secret key

This key signs everyone's login session. Generate one:

```bash
python3 -c "import secrets; print(secrets.token_hex(32))"
```

Then set it before running the server.

PowerShell:
```powershell
$env:SECRET_KEY="paste-the-generated-value-here"
```

Mac or Linux:
```bash
export SECRET_KEY="paste-the-generated-value-here"
```

### 3. Run the server so other devices on your network can reach it

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

`--host 0.0.0.0` is the important part, it makes the server listen on your network interface, not just your own machine. Without it, only `127.0.0.1` on your own computer can connect.

### 4. Find your computer's local IP address

Windows (PowerShell):
```powershell
ipconfig
```
Look for "IPv4 Address" under your active adapter, something like `192.168.1.42`.

Mac:
```bash
ipconfig getifaddr en0
```

Linux:
```bash
hostname -I
```

### 5. Open it from other devices

On your own computer: `http://127.0.0.1:8000/`

On any other device connected to the **same Wi-Fi or network**: `http://<your-ip>:8000/` (for example `http://192.168.1.42:8000/`)

If it doesn't load from another device, your firewall is likely blocking the port. On Windows, you may need to allow Python or port 8000 through Windows Defender Firewall (Control Panel → Windows Defender Firewall → Allow an app through firewall).

## How Accounts and Admin Work

1: The **first person** to sign up automatically becomes the admin. Make sure that's you.
2: Every teammate after that signs up normally and is a regular member.
3: As admin, click the dashboard icon (top right, next to the account icon) to see:
   - **Team tab**: every user, when they joined, when they last logged in, and a "reset password" button for each
   - **Login activity tab**: every login attempt, successful or failed, with timestamp and IP address
4: If someone forgets their password, you (the admin) open the dashboard, find them, click "reset password", and set a new one. Tell them the new password through whatever channel you trust (text, in person, etc).

### Why there's no "recover my password" for regular users

Passwords are stored as bcrypt hashes, a one-way transformation. This is standard practice and intentional: it means that even if your database were ever exposed, nobody could read anyone's actual password back out, including you. That's what makes admin **reset** (setting a new password) the correct approach instead of **recovery** (retrieving the old one), which isn't technically possible with proper hashing.

## How Your Team Uses It

1: Each teammate signs up with their own username and password.
2: Once logged in, click the account icon to add a track: paste a Spotify link, type a category (existing or new), optionally add a note, and submit.
3: The track appears immediately for everyone, since it's all stored in one shared database.
4: Any logged-in teammate can remove any track. If you want deletion locked to only the person who added it, that's a small change, just ask.

## How Playback Works

Every track uses Spotify's official embed player (`open.spotify.com/embed/...`), the same technology Spotify itself provides for embedding songs on other sites. This keeps playback fully licensed: no audio files are hosted or downloaded, only Spotify's own player is displayed. Full playback requires the listener to have a Spotify account; without one, only a short preview plays where available.

## The Background Syncs With What's Playing

The glowing background and the small equalizer bars next to the site name react in real time to whether a track is actually playing. This uses Spotify's official iFrame Playback API, which tells the page when a track starts, pauses, or buffers. When something's playing, the background pulses faster and the bars animate; when everything's paused, it settles back down.

One honest limitation: this reacts to play/pause state, not the actual waveform or beat of the song. Browsers block cross-origin pages (which is what the Spotify embed technically is) from reading another site's raw audio data, so true beat-by-beat visualization isn't possible without hosting the audio ourselves, which would require licensing the actual audio files. This is the closest real sync that's possible while keeping playback fully legal through Spotify's own player.
