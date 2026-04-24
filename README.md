# BFHL — SRM Full Stack Engineering Challenge

## Project Structure

```
bfhl-project/
├── server.js          ← Express API (POST /bfhl)
├── package.json
├── render.yaml        ← Render.com deployment config
├── .gitignore
└── public/
    └── index.html     ← Frontend SPA
```

## Step-by-Step Setup

### 1. Fill in your details in server.js

Open `server.js` and update these three lines near the top:

```js
const USER_ID = "yourname_ddmmyyyy";        // e.g. "johndoe_17091999"
const EMAIL_ID = "your.email@srmist.edu.in";
const COLLEGE_ROLL_NUMBER = "RA2XXXXXXXXX";
```

### 2. Run locally

```bash
npm install
npm start
# Server runs at http://localhost:3000
# Frontend at http://localhost:3000
# API at http://localhost:3000/bfhl
```

### 3. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
gh repo create bfhl-srm --public --push
# OR manually create a repo on github.com and push
```

### 4. Deploy on Render (free)

1. Go to https://render.com and sign up / log in
2. Click **New → Web Service**
3. Connect your GitHub repo
4. Render auto-detects `render.yaml` — click **Create Web Service**
5. Wait ~2 minutes for deploy. Your URL will be:
   `https://bfhl-srm.onrender.com`

### 5. Submit

- **API URL**: `https://bfhl-srm.onrender.com` (evaluator calls `/bfhl`)
- **Frontend URL**: same URL (frontend is served at `/`)
- **GitHub repo**: your public repo URL

## Testing the API

```bash
curl -X POST http://localhost:3000/bfhl \
  -H "Content-Type: application/json" \
  -d '{"data":["A->B","A->C","B->D","X->Y","Y->Z","Z->X","hello","1->2","A->"]}'
```
