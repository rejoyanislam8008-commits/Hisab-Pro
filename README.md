# Hisab Pro — Premium Bengali Finance App

**GitHub-এ একবার পুরো প্রজেক্ট আপলোড করুন। পরের বার কেবল আপডেট ZIP দিয়ে ম্যানুয়ালি Android APK বানান।**

## ১. প্রথমবার GitHub-এ আপলোড (শুধু একবার)

1. `Hisab-Pro-Manual-APK-Source.zip` ফোনে Download করে **Extract / Unzip** করুন।
2. GitHub-এ `hisab-pro` নামে নতুন **Repository** তৈরি করুন।
3. Extract করা ফোল্ডারের **ভেতরের সব ফাইল এবং ফোল্ডার** GitHub-এর Repository root-এ আপলোড করুন: `index.html`, `app.js`, `styles.css`, `assets/`, `android/`, `scripts/`, `updates/`, `.github/workflows/manual-build.yml`, ইত্যাদি।
4. **Commit changes** চাপুন। Default branch-এর নাম `main` রাখুন।
5. Hidden folder `.github` অবশ্যই আপলোড করতে হবে — এটি ছাড়া Actions-এ `Run workflow` দেখাবে না। GitHub browser upload-এ hidden folder ঠিকমতো না উঠলে repository-তে **Add file → Create new file** দিয়ে `.github/workflows/manual-build.yml` তৈরি করে এই প্যাকেজের ফাইলটির পুরো লেখা পেস্ট করুন।
6. GitHub-এর **Actions** tab-এ workflow অনুমোদনের প্রয়োজন হলে Enable করুন।

**এই প্রজেক্টে কোনো `push`, `pull_request`, `schedule` বা auto-deploy workflow নেই।** শুধু আপনার ক্লিকের পর কাজ শুরু হবে।

## ২. প্রথম Android APK নিজে তৈরি করুন

1. Repository → **Actions** → **Hisab Pro - Manual APK and Website**।
2. **Run workflow** চাপুন, `main` নির্বাচন করুন।
3. `build_mode`-এ **`apk_only`** রাখুন → **Run workflow**।
4. Run শেষ হলে একই run-এর নিচের **Artifacts**-এ `Hisab-Pro-Android-APK` থেকে ZIP ডাউনলোড করুন।
5. ওই Artifacts ZIP খুলে **`Hisab-Pro-TEST.apk`** পাবেন। ফোনে ইনস্টল করতে পারবেন (প্রয়োজনে Android-এর Install unknown apps অনুমতি দিন)।

**দ্রষ্টব্য:** Actions-এর Artifacts-এ `ZIP`-এর ভিতরে APK পাওয়া যায়। APK বানানোর জন্য পুরো প্রজেক্ট ZIP প্রতিবার আপলোড করতে হয় না।

## ৩. পরবর্তী আপডেট শুধু ZIP ফাইল দিয়ে

1. পরবর্তী ভার্সনে পাওয়া **`Hisab-Pro-Update-002.zip`** (নাম আলাদা রাখবেন) GitHub Repository-র **`updates/` ফোল্ডারে** আপলোড করুন। **ZIP Extract করবেন না**।
2. **Commit changes** চাপুন। এখানে **কোনো Action স্বয়ংক্রিয়ভাবে চালু হবে না**।
3. আপনার সময়মতো **Actions → Hisab Pro - Manual APK and Website → Run workflow** চাপুন।
4. `apk_only` রেখে Android APK বানান; অথবা `apk_and_web` বেছে Android APK + GitHub Pages ওয়েবসাইট একসাথে বানান।
5. নতুন Run-এর Artifacts থেকে নতুন APK ডাউনলোড করুন।

আপডেট ZIP-এর ভিতরে `app.js`, `styles.css`, `index.html`, `sw.js`, `manifest.webmanifest`, `assets/...` ইত্যাদি পরিবর্তিত **ওয়েব অ্যাপ ফাইল** থাকতে পারে। ZIP-এর ভিতরে শুধু পরিবর্তিত ফাইল থাকলেই হয়। আগের ZIP-গুলো রাখুন; নতুন ZIP-কে আগেরগুলোর পরে প্রয়োগ করা হয়। **APK-এর Android Java/Gradle কোডে পরিবর্তন থাকলে** শুধু ZIP নয়, সংশ্লিষ্ট `android/` ফাইলও পরিবর্তন করতে হবে।

`updates/` ফোল্ডারে নতুন ZIP রাখার পরেও পুরোনো root সোর্স ফাইল মুছবেন না। Build-এর সময় সব আপডেট মিলিয়ে চূড়ান্ত সাইট তৈরি করা হয়; এরপর সেই সাইট APK-এর ভিতরে বসানো হয়।

## ৪. GitHub Pages-এ ওয়েব অ্যাপ চালাতে (ঐচ্ছিক)

- Repository **Settings → Pages → Build and deployment → Source → GitHub Actions** নির্বাচন করুন।
- তারপর Actions-এ **Run workflow → `apk_and_web`** (অথবা `web_only`) নির্বাচন করুন।
- নতুন ওয়েব ভার্সন প্রকাশ হবে। Pages-এর URL দেখানো হবে deployment-এর পরে।

**`apk_only`-তে ওয়েবসাইট পরিবর্তিত হয় না**; আর ZIP আপলোড/Commit করলে স্বয়ংক্রিয়ভাবে কোনো APK বা ওয়েবসাইট তৈরি হয় না।

## ৫. খুব গুরুত্বপূর্ণ: APK সাইনিং ও আগের হিসাব

অ্যাপ **ডেটা সংরক্ষণ করে ফোনের WebView localStorage-এ**, কোনো সার্ভার বা GitHub-এ নয়। APK আপডেট করলে ডেটা রাখার জন্য Android package ID **`com.hisabpro.finance`** এবং **একই সাইনিং কী** ধরে রাখতে হবে।

প্রথম সেটআপে কোনো secrets না দিলে Actions **`Hisab-Pro-TEST.apk`** নামে Debug APK তৈরি করবে। এটি ইনস্টলযোগ্য, কিন্তু GitHub-এর ভিন্ন runner-এ তৈরি অন্য Debug APK **আলাদা ডিবাগ কী দিয়ে সাইন** হতে পারে। সেক্ষেত্রে পুরোনো APK-এর ওপর সরাসরি ইনস্টল করা যাবে না; পুরোনো অ্যাপ Uninstall করলে তার লোকাল ডেটাও মুছে যেতে পারে। তাই নিয়মিত ব্যবহার শুরুর **আগেই** নিজের স্থায়ী signing key সেটআপ করাই সবচেয়ে ভালো।

### একই কী দিয়ে ভবিষ্যতের APK আপডেট রাখতে (Advanced, একবার)

1. নিজের কম্পিউটারে JDK-এর `keytool` দিয়ে নিজস্ব Release keystore বানান (সিক্রেট কী কাউকে পাঠাবেন না):
   ```bash
   keytool -genkeypair -v -keystore hisab-release.jks -alias hisabpro -keyalg RSA -keysize 3072 -validity 10000
   ```
2. সেই ফাইলটি Base64-এ encode করুন। macOS/Linux: `base64 -w 0 hisab-release.jks` (macOS-এ `base64 < hisab-release.jks | tr -d '\n'`)। Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes('hisab-release.jks'))`।
3. GitHub Repository → **Settings → Secrets and variables → Actions → New repository secret**-এ নিচের **চারটি** secrets যুক্ত করুন:
   - `HISAB_KEYSTORE_BASE64` — আপনার keystore ফাইলের Base64
   - `HISAB_STORE_PASSWORD` — keystore password
   - `HISAB_KEY_ALIAS` — `hisabpro` (অথবা আপনার ব্যবহৃত alias)
   - `HISAB_KEY_PASSWORD` — key password
4. এখন থেকে Actions একই কী দিয়ে **`Hisab-Pro-SIGNED.apk`** বানাবে। **মূল `.jks` ফাইল এবং পাসওয়ার্ড নিরাপদ জায়গায় রেখে দিন**। Key হারালে ভবিষ্যতে আগের অ্যাপের ওপর আপডেট ইনস্টল করা যাবে না।

**খেয়াল রাখুন:** প্রথমে Debug APK ইনস্টল করে পরে Release APK ইনস্টল করলে দুইটির স্বাক্ষর মেলে না। আগের Debug APK Uninstall করার আগে Settings থেকে JSON backup নিন, তারপর Release APK ইনস্টল করে JSON restore করুন।

## ৬. হিসাবের ব্যাকআপ

- অ্যাপ Settings → **JSON ব্যাকআপ** থেকে সেভ করুন। Android APK-তে ফোনের Save As ডায়ালগ আসবে; ওয়েব অ্যাপে ব্রাউজার থেকে JSON ফাইল ডাউনলোড হবে।
- Settings → **JSON রিস্টোর** দিয়ে অন্য ফোনেও আগের হিসাব আনা যাবে।
- APK delete/clear data করার আগে অবশ্যই backup রাখুন। GitHub-এ source code থাকা মানে ব্যক্তিগত হিসাবের cloud backup থাকা নয়।

## ৭. অ্যাপের ফিচার

বাংলা প্রিমিয়াম ড্যাশবোর্ড, উপস্থিতি/ছুটি/ওভারটাইম ও বেতন, আয়-ব্যয়, সঞ্চয় ও লক্ষ্য, ধার-দেনা, মাসিক বিল, বাজেট, রিপোর্ট, ক্যালকুলেটর, JSON backup/restore। Android APK অফলাইনেও কাজ করে।

### উন্নয়নকারী নোট

- Source: plain HTML/CSS/JS; কোনো cloud DB, Login বা account sync নেই।
- Website build/test: `python3 -m unittest discover -s tests -v && python3 scripts/build_site.py --repo . --output dist`
- Android web assets: `python3 scripts/prepare_android.py --site dist --android android`
- APK build: Android SDK 35, JDK 17, Gradle 8.11.1 ও AGP 8.9.2। `gradle -p android :app:assembleDebug`।
- Minimum Android 6.0 (API 23)। Chrome/Android System WebView প্রয়োজন।
- Build artifact GitHub-এ সীমিত সময় থাকে; APK আলাদা করে নিরাপদ জায়গায় রাখুন।
