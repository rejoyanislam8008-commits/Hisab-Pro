# Hisab Pro Update ZIP — MANUAL APK BUILDER

**এই ফোল্ডারে একটি নতুন `Hisab-Pro-Update-002.zip` ফাইল আপলোড করুন। ZIP খুলবেন না।**

**ZIP আপলোড বা GitHub Commit করার সঙ্গে সঙ্গে কিছুই চালু হবে না।**

আপনি যখন চাইবেন:

1. GitHub Repository → **Actions**
2. **Hisab Pro - Manual APK and Website**
3. **Run workflow** → `apk_only` (শুধু APK) অথবা `apk_and_web` (APK + ওয়েবসাইট)
4. **Run workflow**
5. Run-এর Artifacts → `Hisab-Pro-Android-APK` ZIP খুলে APK নিন।

প্রতিবার নতুন ZIP-এর আলাদা নাম দিন: `Hisab-Pro-Update-002.zip`, `Hisab-Pro-Update-003.zip` ...

ZIP-এর ভেতরে শুধুমাত্র পরিবর্তিত website ফাইল রাখুন: `index.html`, `app.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, `assets/...`। Android-এর Java/Gradle পরিবর্তন হলে `android/` source আলাদা আপডেট করতে হবে।

**জরুরি:** Debug APK-এর পরের ভার্সন সরাসরি পুরোনো ভার্সনের ওপর ইনস্টল নাও হতে পারে। অ্যাপের হিসাব রাখতে একই Release signing key ব্যবহার করুন ও JSON ব্যাকআপ রাখুন। পূর্ণ নির্দেশনা Repository-র `README.md`-এ আছে।
