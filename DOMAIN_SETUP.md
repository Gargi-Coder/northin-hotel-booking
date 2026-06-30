# 🌐 How to Open northin.com in Any Browser

To type "northin.com" in any browser and see your Northin website,
you need to do 3 things:

───────────────────────────────────────────────────────
## STEP 1 — Buy the Domain "northin.com"
───────────────────────────────────────────────────────

Go to one of these domain registrars and buy northin.com:

| Registrar       | Website                    | Cost/year |
|-----------------|----------------------------|-----------|
| GoDaddy         | https://www.godaddy.com    | ~₹800     |
| Namecheap       | https://www.namecheap.com  | ~₹700     |
| BigRock (India) | https://www.bigrock.in     | ~₹900     |
| Google Domains  | https://domains.google     | ~₹1,000   |

Search for "northin.com" → Add to cart → Purchase.

───────────────────────────────────────────────────────
## STEP 2 — Host Your Website on a Server
───────────────────────────────────────────────────────

### OPTION A — Render.com (FREE, Easiest — Recommended)

1. Go to https://render.com → Sign up free
2. Click "New" → "Web Service"
3. Connect your GitHub repo (upload this project to GitHub first)
   OR use "Deploy from Git"
4. Settings:
   - Build Command:  npm install
   - Start Command:  npm start
   - Port:           3000
5. Click "Create Web Service"
6. Render gives you a URL like: https://northin.onrender.com
7. Note this URL — you need it for Step 3

### OPTION B — Railway.app (FREE tier)

1. Go to https://railway.app → Sign up
2. Click "New Project" → "Deploy from GitHub"
3. Select your repo → Railway auto-detects Node.js
4. Add environment variables from your .env file
5. Your site gets URL like: https://northin.up.railway.app

### OPTION C — VPS (DigitalOcean / AWS / Hostinger)

1. Buy a VPS (DigitalOcean Droplet ~₹700/month)
2. SSH into server, upload project files
3. Run:
   npm install
   npm install -g pm2
   pm2 start server.js --name northin
   pm2 save
4. Note your server's IP address

───────────────────────────────────────────────────────
## STEP 3 — Connect Domain to Your Server
───────────────────────────────────────────────────────

### For Render / Railway:
1. Go to your domain registrar (GoDaddy, Namecheap etc.)
2. Go to DNS Settings for northin.com
3. Add a CNAME record:
   - Type:  CNAME
   - Name:  @  (or www)
   - Value: your-app.onrender.com   ← paste your Render URL
   - TTL:   3600

4. In Render dashboard:
   → Settings → Custom Domains → Add "northin.com"
   → Render gives you an SSL certificate automatically ✅

### For VPS (with IP address):
1. Go to DNS Settings for northin.com
2. Add an A record:
   - Type:  A
   - Name:  @
   - Value: YOUR_SERVER_IP   ← e.g. 134.209.100.12
   - TTL:   3600
3. Also add:
   - Type:  A
   - Name:  www
   - Value: YOUR_SERVER_IP

───────────────────────────────────────────────────────
## STEP 4 — Wait for DNS to Propagate
───────────────────────────────────────────────────────

DNS changes take 10 minutes to 48 hours to spread worldwide.

Check status at: https://dnschecker.org
Type "northin.com" → you'll see green checkmarks when ready.

───────────────────────────────────────────────────────
## ✅ FINAL RESULT
───────────────────────────────────────────────────────

Once done, anyone in the world can type:

    northin.com        ← opens your hotel website
    www.northin.com    ← same website
    https://northin.com ← with SSL padlock 🔒

───────────────────────────────────────────────────────
## QUICK SUMMARY (Cheapest Route)
───────────────────────────────────────────────────────

1. Buy northin.com on BigRock.in (~₹900/year)
2. Host on Render.com (FREE)
3. Connect domain in Render → Custom Domains
4. Wait 30 minutes
5. Type northin.com → your website opens! 🎉

Total cost: ~₹900/year (just the domain)
Hosting: FREE on Render

