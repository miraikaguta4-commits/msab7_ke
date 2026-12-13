# Real Estate Site Git Push Instructions

## 📋 Project Status
Your real estate website project is initialized locally with all files committed:
- `server.js` - Express API + file database
- `public/` - Frontend files (index.html, property.html, admin.html, styles.css, app.js, property.js, admin.js)
- `package.json` - Dependencies (express, multer, nanoid)
- `.gitignore` - Properly configured

## 🔑 Method: HTTPS with Personal Access Token (PAT)

This is the most reliable method for this environment.

### Step 1: Generate a GitHub Personal Access Token

1. Go to: **https://github.com/settings/tokens/new?scopes=repo**
2. **Repository scope** should be pre-selected (ensure `repo` is checked)
3. Optional: Set an expiration (leave default or choose)
4. **Token name**: e.g., "real-estate-push"
5. Click **"Generate token"**
6. **Copy the token immediately** - you won't see it again!

### Step 2: Push Your Project

Run these commands in your terminal:

```bash
cd /home/pope/real-estate-site

# Set git identity (required for pushes)
git config --global user.name "Your Name"
git config --global user.email "you@example.com"

# Add the remote origin (your GitHub repo)
git remote add origin https://github.com/miraikaguta4-commits/msab7_ke.git

# Rename branch to main (if not already)
git branch -M main

# Push to GitHub
git push -u origin main
```

### Step 3: When Prompted for Credentials

**Username**: Your GitHub username (or email)

**Password**: **Paste your Personal Access Token** (the one you generated in Step 1)

> ⚠️ **Important**: Use the PAT as your password, not your GitHub login password!

### Step 4: Cache Credentials (Optional - to avoid re-entering)

```bash
# Cache for 1 hour (3600 seconds)
git config --global credential.helper 'cache --timeout=3600'

# Or use the system default
git config --global credential.helper cache
```

Now future pushes won't prompt for credentials for the set duration.

## 🔐 Alternative: SSH Method

If you prefer SSH and have GitHub keys set up:

```bash
# Add remote with SSH
git remote add origin git@github.com:miraikaguta4-commits/msab7_ke.git
git branch -M main
git push -u origin main
```

Ensure your SSH public key is added to GitHub: https://github.com/settings/keys

## ✅ Verification

After successful push, verify at:
- **Repository URL**: https://github.com/miraikaguta4-commits/msab7_ke
- **Files should include**: server.js, public/, package.json, README.md, .gitignore

## 🛠️ Troubleshooting

| Issue | Solution |
|-------|----------|
| "Bad credentials" | Generate new PAT and use it as password |
| "Permission denied (publickey)" | Use HTTPS+PAT method instead of SSH |
| "fatal: unable to access" | Check token scopes include `repo` |
| Push stalls | Run `git config --global credential.helper cache` |

## 📁 Your Project Files

All these files are already committed locally and ready to push:
```
real-estate-site/
├── server.js          # Express server + API + file DB
├── package.json
├── data/              # Will be created on first run
├── uploads/           # Uploaded property images
└── public/
    ├── index.html     # Home/listings page
    ├── property.html  # Property detail page
    ├── admin.html     # Admin dashboard
    ├── styles.css     # Shared styles
    ├── app.js         # Home page logic
    ├── property.js    # Property detail logic
    └── admin.js       # Admin dashboard logic
```

---
*Generated: December 12, 2026*