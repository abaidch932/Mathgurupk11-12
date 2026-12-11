# Math Guru PK — Mukammal Setup Guide (Roman Urdu)

Yeh guide aapko **Supabase**, **Admin Account**, aur **Netlify + Custom Domain** par Math Guru PK website live karne ka asaan aur mukammal tareeqa batati hai.

---

## Step 1: Supabase Project Banayein
1. [https://supabase.com](https://supabase.com) par jaakar account banayein ya login karein.
2. **New Project** par click karein, project ka naam `math-guru-pk` rakhein, ek strong database password dein, aur region (Singapore ya nearest) select karke **Create new project** dabayein.

---

## Step 2: Database SQL aur Storage Chalayein
1. Apne Supabase Dashboard ke left menu mein **SQL Editor** kholein.
2. **New query** par click karein.
3. Is project ki file `supabase/schema.sql` ka **poora SQL code** copy karein aur SQL Editor mein paste karke **Run** button dabayein.
   - Is se aapki saari tables (`classes`, `subjects`, `chapters`, `exercises`, `questions`, `site_settings`, `admin_users`), Row Level Security (RLS) policies, aur PDF/Logo storage buckets (`exercise-pdfs`, `site-assets`) khud-ba-khud ban jayengi.
   - Saath hi Class 9 aur Class 10 PCTB ka bunyadi structure aur aapke YouTube/WhatsApp/Facebook links bhi add ho jayenge.

---

## Step 3: Sirf Apna Admin Account Set Karein (Public Sign-Up Band Rakhein)
1. Supabase Dashboard mein **Authentication > Providers > Email** kholein:
   - Make sure **Enable Email provider** ON ho.
2. **Authentication > Sign In / Providers** (ya **Authentication > Settings**) mein jaakar:
   - **Allow new users to sign up** ko **OFF** kar dein taake koi bhi bahar ka banda sign up na kar sake.
3. Ab **Authentication > Users** mein jayein -> **Add user > Create new user** par click karein:
   - Apna **Email** aur apna **Password** likhein (Auto Confirm User ON rakhein) aur **Create user** dabayein.
4. Ab dobara **SQL Editor** mein jaakar yeh ek line chalayein (apni exact email likh kar):
   ```sql
   INSERT INTO public.admin_users (email) VALUES ('aapki-email@gmail.com') ON CONFLICT DO NOTHING;
   ```
   - Bas! Ab sirf aapki email aur password se hi Admin Panel mein login aur editing ho sakegi. Code mein koi password nahi likha gaya.

---

## Step 4: Supabase API Keys Copy Karein
1. Supabase Dashboard mein **Project Settings (gear icon) > API** (ya **Connect / Data API**) kholein.
2. Yahan se do cheezein copy karein:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon public key** (`VITE_SUPABASE_ANON_KEY`)

---

## Step 5: Netlify Par Deploy Karein aur Custom Domain Lagayein
1. Apna code GitHub repository par upload (push) karein.
2. [https://app.netlify.com](https://app.netlify.com) par login karein aur **Add new site > Import an existing project** chunein.
3. Apna GitHub repo select karein:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. **Environment variables** mein jaakar yeh dono variables add karein:
   - `VITE_SUPABASE_URL` = aapka Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = aapki Supabase anon public key
5. **Deploy site** dabayein! (`netlify.toml` aur `public/_redirects` pehle se mojood hain isliye `/class-9/mathematics/chapter-4/exercise-4-3` jaise SEO URLs refresh par bhi bilkul theek chalenge.)
6. **Custom Domain lagane ke liye:**
   - Netlify site ke **Domain management > Add a domain** mein apna domain (maslan `mathgurupk.com`) add karein aur apni domain registrar (Namecheap/GoDaddy/Cloudflare) mein Netlify ke DNS records update karein. Free SSL (HTTPS) khud-ba-khud active ho jayega.

---

## Step 6: Admin Panel Kaise Use Karein
1. Website ke bilkul neeche footer mein **Admin Login** link par click karein (ya `/admin/login` kholein).
2. Apni admin email aur password se login karein.
3. Admin Panel se aap bina kisi coding ke:
   - Classes, Subjects, Chapters, Exercises aur Questions add, edit aur delete kar sakte hain.
   - Har Exercise ke andar uska alag **PDF upload, replace ya delete** kar sakte hain (har PDF sirf usi exercise mein show hoga jisme upload kiya gaya ho).
   - Har Exercise mein **YouTube video link** add ya update kar sakte hain (agar video link nahi hoga to khud "Video solution coming soon" likha aayega).
   - **Site & Footer** tab se homepage ka text, logo, social links, Privacy Policy aur Disclaimer bhi edit kar sakte hain.
