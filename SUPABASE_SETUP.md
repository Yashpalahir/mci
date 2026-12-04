# Free Supabase Database Setup Guide (5 Minutes)

Aapka **Murlidhar School Fee Receipt Portal** bina kisi backend server ke seedha **Supabase Free Tier** (500 MB PostgreSQL + Free Head Auth) se connect ho sakta hai.

## Step 1: Free Supabase Account & Project Banayein
1. [https://supabase.com](https://supabase.com) par jayein aur **Start your project** par click karein (GitHub ya Google se free login).
2. **New Project** banayein (Region me `Mumbai (ap-south-1)` select karein taaki India me super fast chale).
3. Ek strong database password set karein aur **Create new project** dabayein.

## Step 2: Database Tables Banayein
1. Left sidebar me **SQL Editor** kholein.
2. Is project ke `supabase/schema.sql` file ka poora code copy karke paste karein aur **Run** click karein.
3. Isse `receipts`, `school_settings`, aur `standard_fee_presets` tables security rules (RLS) ke saath ban jayenge.

## Step 3: Head (Admin) Login User Banayein
1. Left sidebar me **Authentication** -> **Users** par jayein.
2. **Add user** -> **Create new user** click karein.
3. Apna Email (`dpahir9696@gmail.com`) aur password daalein, **Auto Confirm User** tick karein aur save karein.
   *(Tip: Public signups band karne ke liye Authentication -> Sign In / Providers me "Allow new users to sign up" OFF kar sakte hain taaki sirf aap hi login kar sakein!)*

## Step 4: App Connect Karein
1. Supabase me **Project Settings** (gear icon) -> **API** par jayein.
2. Wahan se **Project URL** aur **anon / public key** copy karein.
3. Is folder me `.env.example` ko copy karke `.env` naam ki file banayein aur dono values daalein:
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
4. Ya seedha App ke **Settings -> Cloud Database (Supabase)** tab me bhi URL & Anon Key paste karke test aur save kar sakte hain!
5. App restart karein: `npm run dev`
