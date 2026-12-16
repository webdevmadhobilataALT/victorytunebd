# Victory Tune BD — Production Deploy

| অংশ | কোথায় | কী |
|---|---|---|
| Frontend (React + Vite) | **Netlify** | `netlify.toml` |
| Backend (Django) | **Render** (Docker, free) | `render.yaml`, `Dockerfile`, `gunicorn.conf.py` |
| Database | **Neon** PostgreSQL | `DATABASE_URL` |
| গানের clip | **Cloudinary** (free, card লাগে না) | `CLOUDINARY_URL` |

কাজের ক্রম: **Neon → Cloudinary → ডাটা ও clip পাঠানো (নিজের কম্পিউটার থেকে) → GitHub push → Render → Netlify → CORS বসানো → যাচাই।**

> কোনো secret (password, key) কখনো git-এ commit করবেন না। শুধু dashboard-এ বসাবেন।
> সব variable-এর তালিকা: [.env.example](.env.example)

---

## ১. Neon — database

1. https://console.neon.tech → আপনার project খুলুন (না থাকলে **New Project**, region: **AWS Asia Pacific (Singapore)**)।
2. **Dashboard → Connect** চাপুন।
   - **Connection pooling: বন্ধ রাখুন** (direct connection; host-এ `-pooler` থাকবে না)।
   - যে string আসবে সেটা কপি করুন: `postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require`
3. এটাই আপনার **`DATABASE_URL`**।

> Neon-এ যদি আগে থেকেই এই অ্যাপের টেবিল ও গান থাকে, ধাপ ৩-এর `loaddata` করবেন না।

## ২. Cloudinary — clip রাখার জায়গা

1. https://cloudinary.com/users/register_free → email বা Google দিয়ে sign up (card লাগে না)।
   - কী কাজে লাগাবেন জিজ্ঞেস করলে যেকোনোটা দিন (যেমন "Developer" / "Programmable Media")।
2. Login করে **Dashboard** (বা বাঁ দিকের ⚙ **Settings → API Keys**)।
3. সেখানে **API environment variable** নামে একটা লাইন আছে:
   `CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>`
   - API Secret লুকানো থাকে — 👁 চেপে দেখুন, তারপর পুরো লাইন কপি করুন যাতে `<api_secret>`-এর জায়গায় আসল secret থাকে।
   - `CLOUDINARY_URL=` অংশ বাদে বাকিটা (`cloudinary://...`) হলো আপনার **`CLOUDINARY_URL`**।
4. আর কিছু বানাতে হবে না — folder (`victory-clips`) প্রথম আপলোডে নিজেই তৈরি হবে।

> Free plan: মাসে ২৫ credit (প্রায় ২৫ GB ডাউনলোড)। একটা clip প্রায় ২ MB, তাই হাজার হাজার বার বাজানো যাবে। Dashboard-এ ব্যবহার দেখা যায়।
> Clip-এর লিংক public, কিন্তু নাম এলোমেলো (UUID), তাই আন্দাজে কেউ খুঁজে পাবে না।

## ৩. পুরোনো ডাটা ও clip পাঠানো (নিজের কম্পিউটারে, একবার)

এখনকার ৩০টি গান, ২ জন admin আর ৩০টি clip `db.sqlite3` ও `media/`-তে আছে। এগুলো Neon ও Cloudinary-তে পাঠাতে হবে। PowerShell-এ:

```powershell
cd D:\portfolio_webs\victory-tone-bd
pip install -r requirements.txt
$env:PYTHONUTF8 = "1"

# (ক) SQLite থেকে ডাটা বের করা — DATABASE_URL বসানোর আগে
python manage.py dumpdata --natural-foreign --natural-primary -e contenttypes -e auth.permission -e sessions -e admin.logentry --indent 2 -o production-data.json

# (খ) Neon-এ টেবিল বানানো ও ডাটা বসানো
$env:DATABASE_URL = "postgresql://...আপনার Neon string..."
python manage.py migrate
python manage.py loaddata production-data.json

# (গ) clip গুলো Cloudinary-তে তোলা
$env:CLOUDINARY_URL = "cloudinary://...আপনার Cloudinary লাইন..."
python manage.py upload_clips
```

ঠিক থাকলে দেখাবে `Installed 32 object(s)` এবং `Uploaded 30, already in storage 0.`

তারপর `production-data.json` মুছে দিন (এতে admin password-এর hash আছে; git এটা এমনিতেই বাদ দেয়)। PowerShell window বন্ধ করলে `$env:` variable গুলোও মুছে যাবে।

**নতুন admin লাগলে** (Render free plan-এ Shell নেই, তাই এখান থেকেই): উপরের `DATABASE_URL` বসানো অবস্থায় `python manage.py createsuperuser`। আগের ২ জন admin আগের password দিয়েই কাজ করবে।

## ৪. GitHub-এ push

```powershell
git add -A
git commit -m "Production deploy: Render + Neon + Cloudinary + Netlify"
git push origin main
```

## ৫. Render — backend

1. https://dashboard.render.com → **New + → Blueprint** → GitHub repo **Victory-Tune-BD** → branch `main`।
2. Render `render.yaml` পড়ে **victory-tune-bd-api** service দেখাবে (Docker, Free, Singapore)।
3. যে ঘরগুলো ফাঁকা চাইবে সেখানে বসান:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | Neon-এর string |
   | `CLOUDINARY_URL` | ধাপ ২ থেকে (`cloudinary://...`) |
   | `CORS_ALLOWED_ORIGINS` | এখন `https://example.netlify.app` দিন, ধাপ ৭-এ আসল ঠিকানা বসাবেন |

   `DJANGO_SECRET_KEY` Render নিজেই বানাবে, `DJANGO_DEBUG=0` আগেই দেওয়া আছে, আর `*.onrender.com` ঠিকানা Django নিজেই চিনে নেয়।
4. **Apply** → প্রথম build ৫–১০ মিনিট। প্রতিবার চালু হওয়ার সময় `migrate` নিজে চলে।
5. ঠিকানা কপি করুন, যেমন `https://victory-tune-bd-api.onrender.com`।
6. যাচাই: `https://<render-url>/api/victory-music/quiz/` খুললে JSON আসবে, যাতে `"available": 29` আর ২০টি প্রশ্ন থাকবে। `https://<render-url>/admin/` এ login হবে।

## ৬. Netlify — frontend

1. https://app.netlify.com → **Add new site → Import an existing project → GitHub** → **Victory-Tune-BD**।
2. Build settings `netlify.toml` থেকে নিজে আসবে (`pnpm build`, publish `dist`)। বদলাবেন না।
3. **Environment variables → Add**: `VITE_API_BASE_URL` = Render-এর ঠিকানা (শেষে `/` ছাড়া)।
4. **Deploy** → সাইটের ঠিকানা কপি করুন, যেমন `https://victory-tune-bd.netlify.app` (Site configuration → Change site name দিয়ে নাম বদলানো যায়)।

> `VITE_API_BASE_URL` build-এর সময় কোডে বসে যায়। পরে বদলালে **Deploys → Trigger deploy** করতে হবে।

## ৭. CORS — দুই সাইট জোড়া লাগানো

Render → service → **Environment** → `CORS_ALLOWED_ORIGINS` = Netlify-এর ঠিকানা (যেমন `https://victory-tune-bd.netlify.app`, শেষে `/` নয়; একাধিক হলে কমা দিয়ে)। **Save** করলে Render নিজেই redeploy করবে।

## ৮. শেষ যাচাই

- [ ] Netlify-এর সাইট খুলছে, ডিজাইন আগের মতো।
- [ ] কুইজ শুরু করলে প্রশ্ন আসছে (browser console-এ CORS error নেই)।
- [ ] প্রতিবার নতুন কুইজে প্রশ্ন ও ক্রম আলাদা (random)।
- [ ] প্রতিটি clip বাজছে, ১০ সেকেন্ডে থেমে যাচ্ছে।
- [ ] উত্তর দিলে ঠিক/ভুল দেখাচ্ছে, শেষে স্কোর ঠিক আছে।
- [ ] `/admin/`-এ login হচ্ছে, ৩০টি গান দেখা যাচ্ছে।
- [ ] Admin থেকে একটা clip আপলোড করে Render-এ **Manual Deploy → Deploy latest commit** দিন — তারপরও clip আছে (Cloudinary-তে থাকে বলে)।

অ্যাপে কোনো leaderboard নেই, আর স্কোর browser-এ গোনা হয়। তাই server-এ এ নিয়ে কিছু যাচাই করার নেই।

---

## পরে গান বদলাতে হলে

এখন থেকে **আসল ডাটা Neon ও Cloudinary-তে**। গান যোগ বা বদল করুন সরাসরি `https://<render-url>/admin/` থেকে। আর git push করতে হবে না। Local `db.sqlite3` এখন শুধু নিজের কম্পিউটারে পরীক্ষার জন্য।

## সমস্যা হলে

| লক্ষণ | কারণ / সমাধান |
|---|---|
| Render log-এ `Set DATABASE_URL ...` বা `Set CLOUDINARY_URL ...` | ঐ variable Render-এ বসানো হয়নি |
| Render-এ `DisallowedHost` | নিজের domain লাগালে সেটা `DJANGO_ALLOWED_HOSTS`-এ দিন |
| Netlify সাইটে "কুইজ পাওয়া যায়নি", console-এ CORS error | `CORS_ALLOWED_ORIGINS`-এ Netlify ঠিকানা হুবহু (https, শেষে `/` ছাড়া) |
| প্রশ্ন আসে না, `"available"` ২০-এর কম | `upload_clips` চালানো হয়নি, বা Cloudinary-তে clip নেই (Media Library → `victory-clips`) |
| হঠাৎ গান বাজে না, Cloudinary-তে 420/429 error | মাসের ফ্রি credit শেষ; Dashboard-এ usage দেখুন |
| প্রথমবার খুলতে ৩০–৬০ সেকেন্ড লাগে | Render free plan ঘুমিয়ে ছিল; স্বাভাবিক |
| Netlify build-এ pnpm version error | `package.json`-এ `packageManager: pnpm@10.34.3` দেওয়া আছে; তবুও হলে build log-এর শেষ অংশ পাঠান |
