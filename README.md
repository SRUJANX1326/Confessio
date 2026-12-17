# Confessio 🕶️

> Speak freely from the shadows.
> No names. No faces. Only a number to mark your presence.
> Whisper your darkest secrets into the void and watch strangers answer back.
> Everything stays hidden… until you choose to confess.

An anonymous confession platform with a dark, terminal-style interface. Every user is assigned an anonymous number instead of a name, can post text or image confessions, and can reply to others, with moderation tools for admins.

## Contents

- [What does this app do?](#what-does-this-app-do)
- [Features](#features)
- [Technology stack](#technology-stack)
- [How it works](#how-it-works)
- [Setup and run locally](#setup-and-run-locally)
- [Database setup](#database-setup)
- [Admin access](#admin-access)
- [Deployment](#deployment)
- [Security and limitations](#security-and-limitations)
- [Future improvements](#future-improvements)
- [Repository structure](#repository-structure)
- [Author](#author)

## What does this app do?

Confessio lets people share thoughts, secrets and stories without revealing who they are:

- **Confess anonymously**: post text or image confessions shown only under your anonymous number.
- **Reply to others**: open any confession and join the conversation, still anonymously.
- **Stay in control**: manage your account and view your own confessions, including ones hidden by moderators.
- **Moderation built in**: admins can hide or delete confessions, freeze users and set posting cooldowns.

## Features

- **Anonymous identity**: each user receives a unique anonymous number; usernames are never shown on the feed.
- **Text and image confessions**: attach an image, stored in a Supabase Storage bucket.
- **Replies**: threaded replies under every confession, with a live reply count.
- **Email confirmation**: signup sends a confirmation email through Supabase Auth.
- **Admin panel**: view all users and posts, hide or unhide confessions, delete confessions or users, freeze or unfreeze accounts, and set or clear confession cooldown timers.
- **Hidden posts**: hidden confessions disappear from the public feed but remain visible to their owner and to admins.
- **Dark terminal UI**: green-on-black, monospace styling.

## Technology stack

| Layer | Technology | Why it is used |
|---|---|---|
| Frontend | React 18 | Builds the interface and manages views such as feed, confess, login and admin. |
| Tooling | Create React App (`react-scripts`) | Development server and production build. |
| Backend / database | Supabase (PostgreSQL) | Hosted database for users, posts and replies. |
| Authentication | Supabase Auth | Sends the confirmation email on signup. |
| File storage | Supabase Storage | Stores confession images in the `confession-images` bucket. |

## How it works

1. A user registers with a username, email, phone number and password. A confirmation email is sent.
2. After confirming, the user logs in and is shown the feed.
3. Posting a confession saves it with the user's anonymous number, not their name.
4. Other users expand a confession to read and add replies.
5. Admins use the admin panel to moderate content and users.

## Setup and run locally

### Prerequisites

- Node.js 18 or newer and npm
- Git
- A free [Supabase](https://supabase.com/) project

### 1. Clone and install

```bash
git clone https://github.com/SRUJANx1326/confessio.git
cd confessio
npm install
```

### 2. Add your Supabase credentials

Open `src/supabaseClient.js` and set:

```js
const SUPABASE_URL = 'https://<your-project>.supabase.co';
const SUPABASE_ANON_KEY = '<your-anon-key>';
```

Find both under Supabase dashboard → Settings → API.

### 3. Start the app

```bash
npm start
```

Open http://localhost:3000.

## Database setup

The database is not created automatically. In the Supabase dashboard, open SQL Editor, paste the contents of the schema file (`schema.sql`) and click Run. It creates:

- Tables: `users`, `posts`, `replies`
- Function: `increment_reply_count(post_id)`
- Storage bucket: `confession-images` (public)

For local testing, turn off "Confirm email" under Authentication → Providers → Email.

## Admin access

Register an account with the username `admin`. That account automatically gets the admin panel.

## Deployment

```bash
npm run build
```

Deploy the generated `build/` folder to any static host such as Vercel or Netlify.

## Security and limitations

- The Supabase anon key is meant to be public, but it is only safe with proper Row Level Security. The default setup disables RLS for simplicity, so anyone with the key can read the tables. Enable RLS and write policies before any real-world launch.
- Keep any service-role or secret keys out of the frontend and out of Git.
- Do not collect or store real personal data you cannot protect: the app stores email and phone numbers.
- Anonymous apps can attract abuse. Use the moderation tools and review reported content.
- Not an official product of Supabase or any other provider mentioned.

## Future improvements

- Enable Row Level Security with proper policies.
- Reporting and flagging of confessions.
- Likes or reactions.
- Pagination and infinite scroll.
- Automated tests and screenshots in this README.

## Repository structure

```
confessio/
├── public/          # HTML template
├── src/
│   ├── components/  # Header, setup modal
│   ├── views/       # Auth, Confess, Feed, Admin, Settings
│   ├── App.jsx
│   ├── supabaseClient.js
│   ├── styles.js
│   └── utils.js
├── package.json
└── README.md
```

## Author

Srujan, [GitHub: @SRUJANx1326](https://github.com/SRUJANx1326)

If you find this project useful, consider starring the repository or opening an issue with feedback.
