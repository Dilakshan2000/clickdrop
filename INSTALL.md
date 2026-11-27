# Installing & Configuring ClickDrop

## 1. Configure Firebase (Admin / Owner Setup)
Before distributing to users, connect your free Firebase project:
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Open **Authentication → Sign-in method** and enable **Email/Password**.
3. Open **Project Settings → Your apps → Web app** and copy `firebaseConfig`.
4. Paste your config into `libs/firebase/firebase-auth.js` (replacing the `REPLACE_WITH_YOUR_...` placeholders).

## 2. Publish on GitHub (100% Free)
```bash
cd clickdrop
git init
git add .
git commit -m "Initial ClickDrop release"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/clickdrop.git
git push -u origin main
```
Then go to **Releases → Draft a new release** on GitHub and attach `clickdrop.zip` so users have a direct one-click download link.

## 3. End-User Installation (Chrome / Edge / Brave)
1. Download `clickdrop.zip` from the GitHub Releases page and unzip it.
2. Open `chrome://extensions/`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the `clickdrop` folder.
5. Click the ClickDrop extension icon in the toolbar and **Sign up** or **Sign in**.
