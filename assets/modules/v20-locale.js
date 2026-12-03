/* Hisab Pro 2.0. Offline Bengali/English display layer for legacy screens. */
(() => {
 'use strict';
 const source = `
হোম|Home
রিপোর্ট|Reports
হাজিরা|Attendance
মেনু|Menu
সেটিংস|Settings
নোটিফিকেশন|Notifications
নতুন হিসাব যোগ করুন|Add an entry
হিসাব যোগ করুন|Add an entry
যোগ করুন|Add
＋ যোগ|＋ Add
সব দেখুন|See all
নতুন হিসাব|New entry
হিসাব|Accounts
ওয়ালেট|Wallets
ওয়ালেট|Wallets
নামাজ|Prayer
নামাজ ও আযান|Prayer & adhan
নামাজের সময় ও আযান|Prayer times & adhan
গুরুত্বপূর্ণ সেটিংস|Important settings
বর্তমান ওয়ালেট ব্যালেন্স|Current wallet balance
বিস্তারিত হিসাব|Wallet details
ব্যালেন্স|Balance
ব্যালেন্স দেখান|Show balance
ব্যালেন্স লুকান|Hide balance
ব্যালেন্স লুকানো|Balance hidden
এই মাসের আয়|Income this month
এই মাসের খরচ|Expenses this month
এই মাসের সঞ্চয়|Savings this month
৬ মাসের আয়–ব্যয়|Income & expenses: 6 months
আয়|Income
আয়|Income
ব্যয়|Expenses
খরচ|Expenses
সঞ্চয়|Savings
সঞ্চয়|Savings
সপ্তাহের হাজিরা|Attendance this week
সাম্প্রতিক হিসাব|Recent transactions
সাম্প্রতিক লেনদেন|Recent transactions
পুরো মাস|Full month
এখনো কোনো লেনদেন নেই। হিসাব যোগ করলে এখানে দেখাবে।|No transactions yet. New entries will show here.
এখনো হিসাব নেই। আপনার লেনদেন অনুযায়ী গ্রাফ তৈরি হবে।|No entries yet. Your transactions will appear in the chart.
হাজিরা ও বেতন|Attendance & pay
প্রতিদিনের কাজ, ছুটি এবং ওভারটাইমের হিসাব|Track work days, leave and overtime.
হাজিরা দিন|Add attendance
মোট উপস্থিত|Days present
মোট কাজ|Hours worked
বেতন|Pay
প্রাপ্য বেতন|Pay due
ওভারটাইম|Overtime
ওভারটাইম ঘণ্টা|Overtime hours
কাজের ঘণ্টা|Hours worked
দৈনিক কাজের ঘণ্টা|Daily work hours
তারিখ|Date
হাজিরার অবস্থা|Attendance status
উপস্থিত|Present
অর্ধদিবস|Half day
অর্ধ দিবস|Half day
অনুপস্থিত|Absent
ছুটি|Leave
ছুটির দিন|Day off
রবি|Sun
সোম|Mon
মঙ্গল|Tue
বুধ|Wed
বৃহঃ|Thu
বৃহস্পতি|Thu
শুক্র|Fri
শনি|Sat
যে কোনো তারিখে চাপ দিয়ে হাজিরা, অর্ধদিবস, ছুটি বা ওভারটাইম লিখুন।|Tap a date to log attendance, leave or overtime.
আগের মাস|Previous month
পরের মাস|Next month
এই মাস|This month
হাজিরা সম্পাদনা|Edit attendance
হাজিরা যোগ করুন|Add attendance
মাসের সারাংশ|Monthly summary
মাসিক হিসাব|Monthly accounts
আয়–ব্যয়ের খাতা|Income & expense ledger
প্রতিদিনের সব লেনদেন এক জায়গায়|All daily transactions in one place.
নতুন লেনদেন|New transaction
লেনদেন সম্পাদনা|Edit transaction
মোট আয়|Total income
মোট খরচ|Total expenses
সব|All
খাত / বিভাগ|Category
ক্যাটাগরি|Category
অন্যান্য|Other
যে ওয়ালেটে টাকা আসবে/যাবে|Wallet for this transaction
পেমেন্ট পদ্ধতি|Payment method
কার সাথে লেনদেন|Paid to or received from
রেফারেন্স / রসিদ নম্বর|Reference or receipt number
নোট (ঐচ্ছিক)|Note (optional)
ঐচ্ছিক|Optional
বিস্তারিত লিখুন|Enter details
হিসাবের ধরন|Transaction type
পরিমাণ|Amount
নগদ|Cash
ব্যাংক|Bank
কার্ড|Card
মোবাইল ওয়ালেট|Mobile wallet
যোগ|Add
সংরক্ষণ|Save
সেভ করুন|Save
বাতিল|Cancel
বন্ধ করুন|Close
মুছুন|Delete
সম্পাদনা|Edit
সংশোধন|Edit
খুঁজুন|Search
সেটিংস ও ব্যাকআপ|Settings & backup
অ্যাপকে আপনার মতো সাজিয়ে নিন|Customize the app.
প্রোফাইল ও বেতন|Profile & pay
আপনার নাম|Your name
দৈনিক বেতন|Daily pay
দৈনিক কাজের ঘণ্টা|Daily work hours
মুদ্রা|Currency
সেটিংস সেভ করুন|Save settings
ডেটা ও নিরাপত্তা|Data & security
JSON ব্যাকআপ|JSON backup
JSON রিস্টোর|Restore JSON backup
সব হিসাবের একটি ফাইল|One file with all your accounts
আগের ফাইল থেকে তথ্য আনুন|Load data from a backup file
ডাউনলোড|Download
ইমপোর্ট|Import
এক্সপোর্ট|Export
সব ডেটা মুছুন|Delete all data
এটি ফেরানো যাবে না।|This cannot be undone.
রিসেট|Reset
অ্যাপ ইনস্টল করুন|Install app
অ্যাপের রং ও থিম|Colors & theme
তিনটি থিমের যেকোনোটি বেছে নিন। আপনার হিসাব বদলাবে না।|Choose a theme. Your records will not change.
রয়্যাল লাইট|Royal Light
মিডনাইট ব্লু|Midnight Blue
গ্রাফাইট|Graphite
কোন হিসাব যোগ করবেন?|What would you like to add?
আয় / ব্যয় / সঞ্চয়|Income / expense / saving
হাজিরা / ওভারটাইম|Attendance / overtime
ধার / পাওনা|Debt / receivable
ধার–দেনা|Debts
ধার সম্পাদনা|Edit debt
ধার পরিশোধ|Repay debt
মাসিক বিল|Monthly bills
নতুন নিয়মিত বিল|New recurring bill
সঞ্চয়ের লক্ষ্য|Savings goals
লক্ষ্য|Goal
জমা|Deposit
উত্তোলন|Withdraw
মাসিক বাজেট|Monthly budget
বাজেট সেট করুন|Set budget
বাজেট|Budget
অবশিষ্ট|Remaining
দ্রুত ক্যালকুলেটর|Quick calculator
ক্যালকুলেটর|Calculator
ওয়ালেট ও ট্রান্সফার|Wallets & transfers
ওয়ালেট যোগ করুন|Add wallet
নতুন ওয়ালেট|New wallet
বাজারের লিস্ট|Shopping list
বাজার|Shopping
চাকরি / কোম্পানি|Job / company
চাকরি|Jobs
ব্যবসা|Business
ব্যবসার খাতা|Business ledger
ইনভয়েস|Invoices
পরিবার|Family
সহায়তা|Help
আরও|More
এখনো কোনো রেকর্ড নেই|No records yet
কোনো লেনদেন পাওয়া যায়নি|No matching transactions
কোনো নতুন নোটিফিকেশন নেই|No new notifications
আপনার হিসাব আপডেট আছে।|Your accounts are up to date.
লোকেশন সময়|Location time
ফোনের সময়|Device time
প্রোফাইল|Profile
প্রোফাইল ছবি|Profile photo
ব্যবহারকারী|User
আপনার দৈনন্দিন হিসাব|Your daily accounts
উত্তর|Result
নাম|Name
নগদ টাকা|Cash
পরিষ্কার করুন|Clear
অবস্থা|Status
রং|Colors
বকেয়া|Due
বাকি|Remaining
পরিশোধিত|Paid
নতুন যোগ করুন|Add new
হিসাবের রিপোর্ট|Account reports
আয়–ব্যয়ের রিপোর্ট|Income & expense report
রিপোর্ট ও বিশ্লেষণ|Reports & analytics
লেনদেনের হিসাব|Transactions
মাসিক রিপোর্ট|Monthly report
শহর|City
দেশ|Country
সময় ও অ্যালার্ম|Times & alarms
ফজর|Fajr
যোহর|Dhuhr
আসর|Asr
মাগরিব|Maghrib
এশা|Isha
বেতন ও কাজের হিসাব|Pay & work summary
মোট প্রাপ্য বেতন|Total pay due
কাজের দিন|Days worked
কাজ, ছুটি, OT|Work, leave & overtime
হাজিরা বোর্ড|Attendance calendar
উপস্থিতি|Attendance
হাজিরা নেই|No attendance
এই মাসে হাজিরা নেই|No attendance this month
ঘণ্টা|Hours
ওভারটাইম (ঘণ্টা)|Overtime (hours)
এই দিনের বেতন (ঐচ্ছিক)|Pay for this day (optional)
খালি রাখলে স্বাভাবিক বেতন|Leave blank to use the normal rate
OT গুণক (যেমন 1.5)|Overtime multiplier (e.g. 1.5)
ঘণ্টা ০ থেকে ২৪ এর মধ্যে লিখুন|Enter between 0 and 24 hours.
তারিখ ও হাজিরার অবস্থা দেখুন|Check the date and attendance status.
সঠিক কোম্পানি নির্বাচন করুন|Select a valid company.
বোনাস|Bonus
কর্তন|Deduction
মোট টাকা|Total amount
মোট রেকর্ড|Total records
ধরন|Type
ফাইন্যান্স রিপোর্ট|Finance reports
আপনার অর্থ কোথায় আসছে, কোথায় যাচ্ছে|See where your money comes from and where it goes.
মাসিক বিশ্লেষণ|Monthly analysis
শেষ ৬ মাসের তুলনা|Last 6 months
ছয় মাসের আয় ও খরচের বার চার্ট|Six-month income and expense chart
নোট: মোট আয়ের মধ্যে হাজিরা থেকে গণনা করা বেতনও অন্তর্ভুক্ত। সঞ্চয় জমা/উত্তোলনকে আলাদা হিসাব ধরা হয়।|Total income includes pay calculated from attendance. Savings deposits and withdrawals are tracked separately.
খরচের বিভাগ|Expense categories
টাকার পরিমাণ|Amount
কোনো লেনদেন নেই|No transactions yet
এখনো কোনো খরচ নেই|No expenses yet
প্রতিদিনের লেনদেন|Daily transactions
লেনদেন খুঁজুন...|Search transactions…
সার্চ মুছুন|Clear search
অতিরিক্ত আয়|Extra income
উপহার|Gift
খাবার|Food
বাসা ভাড়া|Rent
যাতায়াত|Transport
মোবাইল/ইন্টারনেট|Mobile & internet
স্বাস্থ্য|Health
শিক্ষা|Education
কেনাকাটা|Shopping
বিল|Bill
সঞ্চয় জমা|Savings deposit
সঞ্চয় উত্তোলন|Savings withdrawal
সঠিক ওয়ালেট নির্বাচন করুন|Select a valid wallet.
সঠিক লেনদেন ও পরিমাণ লিখুন|Enter a valid transaction and amount.
ব্যবসার পেমেন্ট পরিবর্তন করতে ব্যবসার খাতা খুলুন|Open the business ledger to edit the business payment.
ব্যবসার পেমেন্ট মুছতে ইনভয়েস থেকে সংশোধন করুন|Edit the invoice to remove the business payment.
ট্রান্সফার চার্জ পরিবর্তন করতে হলে ট্রান্সফার মুছে আবার যোগ করুন|Remove and re-enter the transfer to change its fee.
ট্রান্সফার চার্জ মুছতে ওয়ালেট থেকে ট্রান্সফারটি মুছুন|Remove the transfer from Wallets to remove its fee.
ধার–দেনার হিসাব|Debts & receivables
কার কাছে কত টাকা পাওনা বা দিতে হবে|Track what others owe you and what you owe.
আমার দেনা|I owe
আমার পাওনা|Owed to me
আমি ধার দিয়েছি|I lent money
আমি ধার নিয়েছি|I borrowed money
পাওনা ও পরিশোধ|Receivables & payments
নতুন ধার–দেনা|Add a debt
দিতে হবে|To pay
পেতে হবে|To receive
ইতিমধ্যে পরিশোধ|Already paid
পরিশোধ হয়েছে|Paid
কত টাকা পরিশোধ হয়েছে?|How much was paid?
ব্যক্তি বা হিসাবের নাম|Person or account name
যেমন: করিম ভাই|e.g. Karim
শেষ তারিখ (ঐচ্ছিক)|Due date (optional)
· শেষ তারিখ:|· Due:
প্রতি কিস্তি (ঐচ্ছিক)|Amount per installment (optional)
প্রতি মাসের কিস্তির দিন|Installment due day
কিস্তির তারিখ|Installment date
মোট টাকা ও পরিশোধের পরিমাণ সঠিক দিন|Enter a valid total and amount paid.
বাকি টাকার মধ্যে সঠিক পরিমাণ দিন|Enter a valid amount no greater than the outstanding balance.
নিয়মিত বিলের তালিকা ও পরিশোধ|Track recurring bills and payments.
বিলের সময়সূচি|Bill schedule
বিলের নাম|Bill name
বিলের পরিমাণ|Bill amount
প্রতি মাসের কত তারিখ|Day of the month
মোট বিল|Total bills
বাকি করুন|Mark unpaid
বিল সম্পাদনা|Edit bill
যেমন: বিদ্যুৎ বিল|e.g. Electricity bill
বিলের তথ্য ঠিক করুন|Check the bill details.
বিলের অবস্থা আপডেট হয়েছে|Bill status updated.
বিল পরিশোধের চিহ্ন শুধু ট্র্যাকিংয়ের জন্য। টাকা খরচ হয়েছে দেখাতে চাইলে আয়–ব্যয়ের খাতাতেও একটি খরচ যোগ করুন।|Marking a bill paid only tracks its status. If needed, enter the expense separately in the ledger.
সঞ্চয় ও লক্ষ্য|Savings & goals
আপনার ভবিষ্যতের জন্য ছোট ছোট সঞ্চয়|Put a little aside for your future.
সঞ্চয়ের খাতা|Savings ledger
সঞ্চয় জমা ও উত্তোলনের মোট হিসাব।|Total savings deposits and withdrawals.
লক্ষ্যে জমা|Goal savings
লক্ষ্যমাত্রা|Target
লক্ষ্যের নাম|Goal name
মোট লক্ষ্য|Total goal
ইতিমধ্যে জমা|Already saved
বর্তমান সঞ্চয়|Current savings
নতুন সঞ্চয়ের লক্ষ্য|New savings goal
সঞ্চয়ের লক্ষ্য সম্পাদনা|Edit savings goal
সঞ্চয়ের লক্ষ্যে টাকা দিন|Add money to a savings goal
মাসিক সঞ্চয়ের লক্ষ্য (ঐচ্ছিক)|Monthly savings goal (optional)
স্বপ্ন পূরণের যাত্রা শুরু করুন|Start working toward your goals.
স্বপ্নের জন্য জমা|Save toward a goal
যেমন: নতুন ফোন|e.g. A new phone
লক্ষ্যে জমা টাকা এবং সাধারণ সঞ্চয়ের খাতার টাকা আলাদাভাবে রাখা হয়, যাতে একই টাকা দুইবার না গোনা হয়।|Goal savings and general savings are kept separately to avoid counting the same money twice.
সঞ্চয়ের লক্ষ্য ও জমার পরিমাণ ঠিক করুন|Check the goal and deposit amounts.
জমার চেয়ে বেশি উত্তোলন করা যাবে না|You cannot withdraw more than was saved.
আগেই ঠিক করুন কত খরচ করবেন|Plan your spending in advance.
মাসিক বাজেট সেট করুন|Set monthly budget
এই বাজেটটি শুধু নির্বাচিত মাসের জন্য প্রযোজ্য হবে।|This budget applies only to the selected month.
খরচের সীমা|Spending limit
বাজেট অবশিষ্ট|Budget remaining
বাজেট ব্যবহার হয়েছে|Budget used
বাজেট প্ল্যান|Budget plan
বাজেট দেখুন|View budget
মাসের বাজেট|Monthly budget
বাজেট সেট করলে খরচের সীমা দেখতে পাবেন।|Set a budget to see your spending limit.
মাসিক বাজেট সেট করলে খরচের অগ্রগতি এখানে দেখতে পারবেন।|Set a monthly budget to track your spending here.
সঠিক বাজেট লিখুন|Enter a valid budget.
ছোটখাটো যোগ–বিয়োগ, গুণ ও ভাগ|Quick addition, subtraction, multiplication and division.
এখানে হিসাব করলে লেনদেনে কোনো পরিবর্তন হয় না। লেনদেন রাখতে হলে ‘যোগ করুন’ ব্যবহার করুন।|The calculator does not change your records. Select Add to save a transaction.
দ্রুত হিসাব করুন|Calculate
সঠিক পরিমাণ লিখুন|Enter a valid amount.
ত্রুটি|Error
সঠিক প্রোফাইল তথ্য লিখুন|Enter valid profile details.
প্রোফাইল ও বেতন সেভ হয়েছে|Profile and pay saved.
প্রোফাইল ও ডেটা|Profile & data
আপনার তথ্য ডিভাইসের ব্রাউজারে থাকে। অন্য ফোনে নিতে JSON ব্যাকআপ ব্যবহার করুন। ব্রাউজারের ডেটা মুছে ফেললে ব্যাকআপ ছাড়া তথ্য ফেরানো যাবে না।|Your data is stored in this browser. Use a JSON backup to move it to another phone. Clearing browser data removes records that were not backed up.
সমস্ত হিসাব আপনার এই ব্রাউজারেই থাকে। কোনো অ্যাকাউন্ট ছাড়াই কাজ করে। নিয়মিত JSON ব্যাকআপ ডাউনলোড করে রাখুন।|Your accounts stay in this browser. No account is required. Download JSON backups regularly.
GitHub Pages-এর HTTPS লিংক Chrome-এ খুলে ব্রাউজারের মেনু থেকে|Open the HTTPS GitHub Pages link in Chrome and choose
বেছে নিন।|from the browser menu.
ব্রাউজারের মেনু থেকে Add to Home screen বেছে নিন|Choose Add to Home screen from the browser menu.
Hisab Pro v1.1 · GitHub Pages PWA · অফলাইনেও আগের হিসাব দেখা ও লেখা যায়।|Hisab Pro · GitHub Pages PWA · View and enter records offline.
নতুন রেকর্ড যোগ করে শুরু করুন|Add a record to get started.
কোনো মন্তব্য নেই|No notes
সব হিসাব|All accounts
সব রিপোর্ট|All reports
সব হিসাবের টুলস|All finance tools
আপনার দৈনন্দিন জীবনের হিসাব—একটি অ্যাপেই|Everyday finances in one app.
আজকের ছোট্ট পরামর্শ|A quick tip
দিন শেষে এক মিনিট সময় নিয়ে আয়, খরচ ও হাজিরা লিখে রাখুন। আপনার মাসিক হিসাব নিজে থেকেই প্রস্তুত হবে।|Spend a minute logging income, expenses and attendance. Your monthly report will be ready automatically.
“সঠিক হিসাব|“Good records
সফল জীবনের চাবিকাঠি”|are a key to success.”
শুভ সকাল!|Good morning!
শুভ বিকাল!|Good afternoon!
শুভ সন্ধ্যা!|Good evening!
নমুনা হিসাব|Sample data
এটি|This is
—নিজের হিসাব শুরু করলে নমুনা মুছে যাবে।|. Sample data is removed when you start your own records.
নিজের হিসাব শুরু|Start my own records
নিজের হিসাব শুরু হয়েছে|Your own accounts are ready.
নমুনা হিসাব মুছে নিজের খালি হিসাব শুরু করবেন?|Remove the sample data and start with empty accounts?
হিসাব সফলভাবে সংরক্ষিত হয়েছে ✓|Record saved ✓
সংরক্ষণ করা যায়নি|Unable to save.
রেকর্ড মুছে ফেলা হয়েছে|Record deleted.
এই রেকর্ডটি স্থায়ীভাবে মুছে ফেলতে চান?|Permanently delete this record?
এটি ফেরানো যাবে না|This cannot be undone.
সতর্কতা! আপনার সব হিসাব মুছে যাবে। আগে ব্যাকআপ নিন। মুছতে চান?|Warning: this will delete all your accounts. Back up your data first. Continue?
শেষ নিশ্চিতকরণ: সব লেনদেন, হাজিরা, বিল ও সঞ্চয়ের লক্ষ্য মুছবেন?|Final confirmation: delete all transactions, attendance, bills and savings goals?
সমস্ত হিসাব মুছে দেওয়া হয়েছে|All accounts deleted.
ব্যাকআপ ডাউনলোড শুরু হয়েছে|Backup download started.
ব্যাকআপ রিস্টোর হয়েছে|Backup restored.
ইমপোর্ট করলে বর্তমান সব হিসাব বদলে যাবে। আগে ব্যাকআপ নেওয়া ভালো। চালাবেন?|Importing replaces your current records. Back them up first. Continue?
ফাইলের তথ্য সঠিক নয়|The file data is invalid.
ফাইলটি পড়া যায়নি|The file could not be read.
এটি Hisab Pro v1 ব্যাকআপ নয়|This is not a Hisab Pro v1 backup.
২ MB-এর ছোট JSON ফাইল দিন|Choose a JSON file under 2 MB.
স্টোরেজ পূর্ণ। ব্যাকআপ নিয়ে জায়গা খালি করুন।|Storage is full. Back up your records and make room.
আগে কাস্টমার বা সাপ্লায়ার যোগ করুন|Add a customer or supplier first.
আগের হিসাব সংরক্ষিত|Existing accounts kept
আগের সপ্তাহ|Previous week
পরের সপ্তাহ|Next week
আজ|Today
কাজ|Work
আপনার অর্থের সংক্ষিপ্ত চিত্র|An overview of your finances
আপনার আগের সঞ্চয়ের লক্ষ্য ও জমা/উত্তোলনের ইতিহাসই এখানে দেখানো হচ্ছে—নতুন করে হিসাব তৈরি করা হয়নি।|This shows your existing goals and deposit or withdrawal history. No new records were created.
আর্থিক সারাংশ|Financial summary
আয়ের লেনদেন|Income transactions
খরচের লেনদেন|Expense transactions
এই মাসে খরচ নেই|No expenses this month
এই মাসে লেনদেন নেই|No transactions this month
এই মাসের বাজেট|This month's budget
এই মাসের সারাংশ|This month's summary
এখন নমুনা হিসাব দেখছেন।|You are viewing sample data.
এখনো সঞ্চয়ের লক্ষ্য নেই।|No savings goals yet.
প্রতিটি অ্যাকাউন্টের টাকা আলাদা রাখুন|Keep each account's funds separate.
ওয়ালেটের বর্তমান ব্যালেন্স|Current wallet balance
সব ওয়ালেট|All wallets
পুরোনো/মুছে ফেলা ওয়ালেট|Old or deleted wallet
💳 ওয়ালেট|💳 Wallets
💳 মাল্টি ওয়ালেট|💳 Multiple wallets
💳 ওয়ালেটে মোট|💳 Wallet total
ওয়ালেটে ধরা হয়েছে। প্রয়োজনে লেনদেন সম্পাদনা করে সঠিক ওয়ালেট নির্বাচন করুন এবং ওয়ালেটের শুরুর ব্যালেন্স ঠিক করুন। বেতন হিসাব আলাদা—বেতন পাওয়ার পর আয় হিসেবে যোগ করলে ওয়ালেটে জমা হবে।|is included in the wallet. Edit the transaction to select the correct wallet and set its opening balance if needed. Pay is separate until you receive and record it.
নগদ নিট = ওয়ালেটে নথিভুক্ত আয় − নথিভুক্ত খরচ। প্রাপ্যসহ নিট = প্রাপ্য বেতন ও অন্যান্য আয় − খরচ। এগুলি আলাদা সূচক; বেতন হাতে পাওয়ার আগে ওয়ালেটের ব্যালেন্সে যোগ হয় না। সঞ্চয়ের স্থানান্তরকে আয় বা খরচের সঙ্গে মেশানো হয়নি।|Cash net is recorded wallet income minus recorded spending. Net including expected pay includes pay due and other income minus spending. Expected pay is not in the wallet, and savings transfers are counted separately.
নগদ লেনদেনের নিট|Net recorded cash flow
প্রাপ্যসহ মাসিক নিট|Monthly net including pay due
প্রাপ্য আয়|Expected income
নিট আয়|Net income
বেতনসহ|Including pay
গত ৬ মাসের তুলনা|Last six months
৮ মাসের আয় ও খরচের তুলনা|Eight-month income and spending comparison
এই মাসে অর্জিত|Earned this month
এই মাসের অর্জিত|Earned this month
অগ্রিম সমন্বয়ের পর|After advances
সমন্বয়ের পর|After adjustment
অগ্রিমের পরিমাণ|Advance amount
কোন মাসের অগ্রিম|Month for the advance
কোন চাকরি?|Which job?
চলতি মাসের চাকরির হিসাব|This month's job summary
চাকরি ও বেতন|Jobs & pay
চাকরি ও বেতন ম্যানেজার|Jobs & pay manager
একাধিক চাকরি · ছুটি · বেতন অগ্রিম|Multiple jobs · leave · pay advances
একাধিক চাকরি, হাজিরা, ছুটি ও বেতন অগ্রিম|Multiple jobs, attendance, leave and pay advances
কোম্পানি / চাকরির নাম|Company or job name
চাকরি সম্পাদনা|Edit job
চাকরির তথ্য পরিবর্তন|Edit job details
চাকরি সংরক্ষিত হয়েছে|Job saved.
নতুন চাকরি যোগ|Add a job
প্রধান চাকরির বেতন পরিবর্তন|Edit pay for the main job
দৈনিক ঘণ্টা|Hours per day
ওভারটাইম গুণক|Overtime multiplier
বেতন অগ্রিম|Pay advance
বেতন অগ্রিম লিখুন|Log a pay advance
এখানের অগ্রিম বেতনের পাওনা সমন্বয় করে; ওয়ালেটে নতুন টাকা যোগ করে না। প্রকৃত টাকা হাতে পেলে আলাদা আয় লেনদেন লিখুন, যাতে দুবার গণনা না হয়।|An advance here adjusts pay due and does not add money to a wallet. Record actual income separately only when you receive it to avoid double counting.
সঠিক অগ্রিম ও তারিখ লিখুন|Enter a valid advance and date.
অগ্রিম সংরক্ষিত হয়েছে|Advance saved.
এই অগ্রিমের রেকর্ড মুছে ফেলবেন?|Delete this advance record?
অগ্রিমের হিসাব মুছে দেওয়া হয়েছে|Advance deleted.
সঠিক চাকরি ও বেতনের তথ্য দিন|Enter valid job and pay details.
৩০টির বেশি চাকরি রাখা যাবে না|You can keep up to 30 jobs.
তারিখে চাপ দিয়ে হাজিরা লিখুন|Select a date to enter attendance.
দিনে চাপ দিয়ে হাজিরা লিখুন|Select a day to enter attendance.
হাজিরা লিখুন|Enter attendance
হাজিরা ক্যালেন্ডার|Attendance calendar
হিসাব যোগ করলে এখানে দেখা যাবে।|New entries will appear here.
হিসাব যোগ করলে এখানে মাসিক গ্রাফ দেখাবে|Add entries to see the monthly chart.
হিসাব সংরক্ষিত হয়েছে|Record saved.
আপনি ঠিক করুন হোম স্ক্রিনে কী দেখাবে|Choose what appears on the home screen.
আপনার পছন্দমতো Light বা Dark নির্বাচন করুন। পরিবর্তন সেভ থাকবে; হিসাবের ডেটা অপরিবর্তিত থাকবে।|Choose Light or Dark. Your preference is saved without changing your records.
অ্যাপের রং ও থিম|Colors & theme
লাইট থিম চালু করুন|Switch to light theme
ডার্ক থিম চালু করুন|Switch to dark theme
ড্যাশবোর্ড সাজান|Customize dashboard
✨ ড্যাশবোর্ড সাজান|✨ Customize dashboard
⚙ সাজান|⚙ Customize
কার্ড দেখান ও সাজান|Show and arrange cards
কার্ডের আকার|Card size
কম জায়গায় বেশি তথ্য|Show more in less space
কমপ্যাক্ট ড্যাশবোর্ড|Compact dashboard
তীর দিয়ে অবস্থান পরিবর্তন করতে পারবেন|Use the arrows to change the order.
দেখান|Show
লুকান|Hide
হোম স্ক্রিনে দেখা যাবে|Shown on the home screen
হোম স্ক্রিনে লুকানো|Hidden from the home screen
দ্রুত সারাংশ|Quick summary
দ্রুত কাজ|Quick actions
দৈনিক আয়–ব্যয় · শেষ ৭ দিন|Daily income & spending · last 7 days
সর্বশেষ ৩টি হিসাব|Last three entries
বিস্তারিত হিসাব মেনুতে|More details in the menu
↖ হোম দেখুন|↖ View home
সুপ্রভাত|Good morning
শুভ সকাল|Good morning
শুভ বিকাল|Good afternoon
শুভ সন্ধ্যা|Good evening
শুভ রাত|Good night
সঠিক হিসাব|Accurate accounts
সুন্দর আগামী|A better tomorrow
সফল জীবনের চাবিকাঠি|A key to success
সকল হিসাব আপনার নিয়ন্ত্রণে|All your accounts under your control
আমার হিসাব|My accounts
আমার স্মার্ট হিসাব|My smart accounts
জীবন ও হিসাব|Life & finances
জীবন ও পরিকল্পনা|Life & planning
জীবন ও হিসাবের ট্যাব|Life and finance tabs
পরিবার, বিল, দেশে টাকা, সঞ্চয় ও রিমাইন্ডার|Family, bills, remittances, savings and reminders
পরিবার · মাসিক খরচ · দেশে টাকা · সঞ্চয় ও রিমাইন্ডার|Family · monthly costs · remittances · savings & reminders
পরিবারের খরচ|Family expenses
পরিবারের সদস্য|Family member
সদস্যের নাম|Member name
সদস্য সম্পাদনা|Edit member
সম্পর্ক (যেমন মা, বাবা)|Relationship (e.g. mother, father)
মোবাইল নম্বর|Phone number
ফোন (ঐচ্ছিক)|Phone (optional)
নোট|Note
ঠিকানা বা বিবরণ|Address or details
খাত অনুযায়ী বাজেট|Budget by category
খাতভিত্তিক বাজেট যোগ করুন।|Add budgets for each category.
＋ বিভাগভিত্তিক বাজেট|＋ Category budget
মাসিক সীমা|Monthly limit
মাসিক সীমা বদলান|Change monthly limit
মাসের খরচ|Monthly spending
মাসের হিসাব|Monthly accounts
পরিকল্পনা ও সতর্কতা|Plans & alerts
প্রতি মাস ও খাতের জন্য আলাদা সীমা|Separate limits by month and category
স্মার্ট মাসিক বাজেট|Monthly budget planner
সেট করা নেই|Not set
বাজেট এখনো সেট করা হয়নি|No budget has been set yet.
বাজেট বাকি|Budget left
সীমা ছাড়িয়েছে|Over the limit
সীমার মধ্যে|Within the limit
🎯 বাজেটের অবশিষ্ট|🎯 Budget remaining
পুরোনো লক্ষ্য|Existing goals
মোট লক্ষ্যে জমা|Total saved for goals
সঞ্চয়ের মোট লক্ষ্য|Total savings target
সঞ্চয়ের সব লক্ষ্য|All savings goals
লক্ষ্যভিত্তিক মাসিক সঞ্চয়|Monthly savings by goal
সঞ্চয়ের অগ্রগতি|Savings progress
মাসিক পরিকল্পনা, জমা ও উত্তোলনের ইতিহাস|Monthly plan and deposit and withdrawal history
নতুন জমা বা উত্তোলন করলে এখানে তারিখসহ দেখা যাবে।|New deposits or withdrawals will appear here with their dates.
জমা–উত্তোলনের ইতিহাস|Deposit & withdrawal history
🐷 সঞ্চয়ের রিপোর্ট|🐷 Savings report
⬇ সঞ্চয় রিপোর্ট PDF|⬇ Savings report PDF
কেনাকাটা (সাপ্লায়ার)|Purchases (supplier)
বিক্রি (কাস্টমার)|Sales (customer)
কাস্টমার|Customer
কাস্টমার/সাপ্লায়ার|Customer / supplier
সাপ্লায়ার|Supplier
কাস্টমারের পাওনা|Customer balance
কাস্টমার থেকে পাওনা|Due from customers
সাপ্লায়ার বকেয়া|Supplier balance
সাপ্লায়ারকে দিতে হবে|Due to suppliers
কাস্টমারদের নাম, যোগাযোগ ও বকেয়ার হিসাব|Customer names, contacts and outstanding balances
সাপ্লায়ারদের নাম, কেনাকাটা ও পরিশোধের হিসাব|Supplier details, purchases and payments
ছোট ব্যবসা, কাস্টমার–সাপ্লায়ার, ইনভয়েস ও পাওনা|Small-business accounts, customers, suppliers, invoices and balances
ব্যবসার বিভাগ|Business section
নতুন কাস্টমার / সাপ্লায়ার|New customer or supplier
ব্যক্তি বা প্রতিষ্ঠানের নাম|Person or business name
যোগাযোগ দেওয়া হয়নি|No contact details
যোগাযোগ সংশোধন|Edit contact details
অনামা|Unnamed
যেমন: কোম্পানি A|e.g. Company A
বিক্রি|Sales
মোট বিক্রি|Total sales
মোট ব্যয়|Total expenses
মোট দেনা|Total owed
মোট বকেয়া|Total outstanding
বিক্রি − কেনাকাটা|Sales minus purchases
বিক্রির মোট বিল|Total sales invoiced
কেনাকাটার মোট বিল|Total purchases invoiced
এটি চূড়ান্ত লাভ নয়; অন্যান্য খরচ/স্টক বাদ নেই|Not final profit. Other expenses and stock are not included.
সাম্প্রতিক ইনভয়েস|Recent invoices
সব ইনভয়েস|All invoices
নতুন বিক্রি / কেনাকাটার বিল|New sales or purchase invoice
বিক্রি ও কেনাকাটার বিল, পরিশোধ ও বকেয়া|Sales and purchase invoices, payments and balances
বিক্রি ও কেনাকাটার হিসাব ইনভয়েসে থাকে। টাকা পাওয়া বা দেওয়ার সময়ই সংশ্লিষ্ট ওয়ালেটে আয়/ব্যয়ের লেনদেন একবার যোগ হয়।|Sales and purchases are recorded as invoices. An income or expense entry is added to the relevant wallet only when you receive or make a payment.
বিল তৈরি করলে এখনই ওয়ালেটে টাকা যোগ/বিয়োগ হবে না। টাকা পাওয়ার বা দেওয়ার সময় “পেমেন্ট” যোগ করবেন।|Creating an invoice does not change a wallet balance. Add a payment when money is received or sent.
বিলের তারিখ|Invoice date
বিলের ধরন|Invoice type
পরিশোধের শেষ দিন|Payment due date
পণ্য বা সেবা|Product or service
পণ্য/সেবার নাম|Product or service name
দাম|Price
একক মূল্য|Unit price
লাইন মুছুন|Remove line
পরিশোধ|Payment
পাওয়া নগদ/ব্যাংক পেমেন্ট|Cash or bank payment received
পরিশোধ করা হয়েছে|Paid
পরিশোধ বাকি|Payment due
পরিশোধ সম্পন্ন|Payment complete
দেওয়া হয়েছে|Paid out
পাওনা|Due
কিস্তি ট্র্যাকার|Installment tracker
কিস্তি পরিশোধের ইতিহাস|Installment payment history
কখন কত টাকা দিয়েছেন—সব ইতিহাস ও রসিদ|Payment dates, amounts and receipts
কিস্তির সময় এসেছে|Installment due
· কিস্তির সময়|· Installment due
বিল ও কিস্তির রিমাইন্ডার|Bill and installment reminders
এগুলি অ্যাপ খোলার সময় দেখা যায়। ফোন বন্ধ থাকলে ব্যাকগ্রাউন্ড নোটিফিকেশন পাঠানো হয় না। পরিশোধ করলে সংশ্লিষ্ট বিল বা ঋণের পেজে আপডেট করুন।|These reminders appear when the app is open. No notifications are sent while the phone is off. Update the bill or debt after paying it.
ধার–দেনা যোগ করুন, এখানে কিস্তির হিসাব আসবে।|Add a debt to see its installments here.
＋ কিস্তি যোগ|＋ Add installment
রেমিট্যান্স + ফি|Remittance + fee
রসিদ|Receipt
সর্বশেষ লেনদেনের রসিদ|Latest transaction receipt
তারিখ, পেমেন্ট পদ্ধতি, ব্যক্তি ও নোটসহ রসিদ তৈরি করুন।|Create a receipt with the date, payment method, person and note.
প্রতিটি লেনদেনের রসিদ ও দিনভিত্তিক বিবরণ|Receipts for transactions and daily details
দিনভিত্তিক বিস্তারিত খাতা|Daily ledger
ডাউনলোডযোগ্য রিপোর্ট|Downloadable reports
আপনার হিসাবের PDF ফাইল তৈরি করুন|Create a PDF of your records
⬇ মাসিক হিসাব PDF|⬇ Monthly accounts PDF
⬇ স্টেটমেন্ট PDF|⬇ Statement PDF
📄 মাসিক PDF রিপোর্ট|📄 Monthly PDF report
🧾 বেতন স্লিপ PDF|🧾 Pay slip PDF
CSV Excel-এ খোলা যায়। Android WebView-তে PDF/CSV সেভ ও শেয়ার ফোনভেদে ভিন্ন হতে পারে।|CSV opens in Excel. Saving or sharing PDF/CSV on Android may vary by phone.
রিপোর্টের PDF অফলাইনেই তৈরি হয়। বাংলা অক্ষর ঠিক রাখতে PDF-এ রিপোর্টের পৃষ্ঠাগুলো ছবির আকারে রাখা হয়।|Report PDFs are created offline. The pages are rendered as images to preserve Bengali text.
সারাংশ|Summary
বিস্তারিত আয়–ব্যয় বিশ্লেষণ|Detailed income and spending analysis
📈 এই মাসে আয় / ব্যয়|📈 Income & spending this month
লেনদেন|Transaction
সার্চ|Search
লেনদেন খুঁজুন|Find transactions
খোঁজার ফলাফল|Search results
সব ফিল্টার মুছুন|Clear all filters
সব রেকর্ডের মধ্যে সার্চ|Search all records
সব বছরের লেনদেন এক জায়গায় খুঁজুন|Search transactions across all years
প্রথম ৩০০টি দেখানো হচ্ছে। ফিল্টার আরও নির্দিষ্ট করুন।|Showing the first 300 results. Narrow your filters.
তারিখ, ক্যাটাগরি, নাম, বাজারের পণ্য বা টাকার পরিমাণ|Date, category, name, shopping item or amount
সর্বনিম্ন টাকা|Minimum amount
সর্বোচ্চ টাকা|Maximum amount
শুরু|Start
শেষ|End
🔍 উন্নত খোঁজ ও ফিল্টার|🔍 Advanced search & filters
🔎 সব লেনদেন|🔎 All transactions
🔎 সার্চ|🔎 Search
🛒 বাজার|🛒 Shopping
🛒 বাজারের হিসাব|🛒 Shopping accounts
ডেটা কোথায় থাকে?|Where is my data stored?
আপনার হিসাবের PDF ফাইল তৈরি করুন|Create a PDF of your accounts
🛡️ ব্যাকআপ|🛡️ Backup
🛡️ ব্যাকআপ ও নিরাপত্তা|🛡️ Backup & security
⬆ JSON রিস্টোর|⬆ Restore JSON
⬇ সব হিসাব ব্যাকআপ|⬇ Back up all accounts
APK আপডেট করার আগে|Before updating the APK
Clear Data বা Uninstall করবেন না।|Do not clear app data or uninstall.
অ্যাপের সংস্করণ|App version
একই Signing Key|same signing key
দিয়ে তৈরি হতে হবে, Version Code বাড়াতে হবে। আপডেটের আগে JSON ব্যাকআপ ফোনের Files অ্যাপে আছে কি না দেখুন।|as the previous version, with a higher version code. Check for a JSON backup in Files before updating.
নতুন APK অবশ্যই পুরোনো APK-এর|The new APK must use the
v1.0 থেকে একই ডেটা স্টোরেজ ব্যবহার করা হয়।|The same data storage has been used since v1.0.
v1.1 আপডেট তথ্য|v1.1 update information
ওয়ালেট, বাজার, বেতন, সঞ্চয় এবং পুরোনো সব হিসাব একই ফাইলে|All wallets, shopping, pay, savings and old accounts in one file
নতুন ওয়ালেট • বাজার • সার্চ • নিরাপদ ডেটা|New wallets • shopping • search • data safety
নতুন ফিচার, পুরোনো হিসাব অক্ষত|New features, existing accounts intact
নতুন টুলস|New tools
নতুন কিস্তি, বোনাস, বাজেট ও সঞ্চয়ের রেকর্ড JSON ব্যাকআপে রাখা হয়। ব্রাউজারের ডেটা মুছলে তথ্য হারাতে পারেন; আপডেটের আগে JSON ব্যাকআপ নিন।|JSON backups include installments, bonuses, budgets and savings. Clearing browser data may erase records, so back up before updating.
সব তথ্য এই ফোনে সংরক্ষিত থাকে। নিয়মিত JSON ব্যাকআপ নিন।|Data is stored on this phone. Make a JSON backup regularly.
সব হিসাব এই ফোনে থাকে এবং JSON ব্যাকআপে সংরক্ষিত হয়। প্রয়োজনে নিয়মিত ব্যাকআপ নিন।|Accounts stay on this phone and are included in JSON backups. Back up regularly as needed.
Hisab Pro আপনার ফোনের অ্যাপ স্টোরেজে ডেটা রাখে। স্বয়ংক্রিয় ক্লাউড ব্যাকআপ বা সার্ভারে আপলোড হয় না। ফোন নষ্ট হলে ব্যাকআপ ছাড়া হিসাব ফেরানো যাবে না।|Hisab Pro stores accounts on your phone and does not automatically back them up to a server. If the device breaks, unbacked-up data cannot be restored.
ফোনে নতুন APK ইনস্টলের নিয়ম|How to update the APK on your phone
পুরোনো হিসাব সংরক্ষণের কেন্দ্র|Backup centre for existing records
ফাইলের তথ্য|File information
রিস্টোর করার আগে বর্তমান ডেটার একটি জরুরি কপি এই ডিভাইসে সংরক্ষণের চেষ্টা করা হবে। পুরোনো তথ্য বদলানোর আগে নিশ্চিতকরণ দেখাবে।|The app will try to save an emergency copy on this device before restoring and ask you to confirm before replacing old data.
বিস্তারিত হিসাব|Wallet details
প্রোফাইল খুলুন|Open profile
ট্রান্সফার|Transfer
বন্ধ|Off
সামনে|Upcoming
তারিখ পেরিয়েছে|Overdue
হিসাব বুঝে নিন|Understand your accounts
অজানা|Unknown
অতিরিক্ত আয় ও কর্তনের পরিষ্কার ইতিহাস|A clear history of bonuses and deductions
অফলাইন মাল্টি ওয়ালেট ও স্মার্ট ব্যাকআপ|Offline wallets and backups
আগে অন্তত দুটি ওয়ালেট তৈরি করুন|Create at least two wallets first.
আগে পরিবারের একজন সদস্য যোগ করুন|Add a family member first.
আপনার তথ্য নিরাপদে|Keep your information safe
আপনার সব হিসাব,|All your accounts,
একটি গোছানো জায়গায়।|in one organized place.
আপনার সর্বশেষ লেনদেন|Your latest transaction
আমার হাজিরা|My attendance
আরও প্রয়োজনীয় টুলস|More useful tools
আলাদা দুটি ওয়ালেট নির্বাচন করুন|Select two different wallets.
আয় ও বেতন থেকে খরচ বাদ|Income and pay minus spending
ইনভয়েস আছে, ধরন বদলানো যাবে না|You cannot change the type while there are invoices.
ইনভয়েস পেমেন্ট|Invoice payment
ইনভয়েস মুছে গেছে|Invoice deleted.
ইনভয়েস সেভ হয়েছে|Invoice saved.
ঋণ পরিশোধ|Debt repayment
এই ওয়ালেটে লেনদেন আছে। আগে সেগুলো অন্য ওয়ালেটে নিন।|This wallet has transactions. Move them to another wallet first.
এই কিস্তির রেকর্ড মুছলে পরিশোধিত টাকাও কমবে। নিশ্চিত?|Deleting this installment lowers the amount recorded as paid. Continue?
এই ট্রান্সফার মুছলে দুই ওয়ালেটের ব্যালেন্স বদলাবে। মুছবেন?|Deleting this transfer changes both wallet balances. Continue?
এই পেমেন্ট বাতিল করলে সংশ্লিষ্ট আয়/ব্যয় লেনদেনও মুছে যাবে। নিশ্চিত?|Canceling this payment also deletes its linked income or expense. Continue?
এই বোনাস বা কর্তনের রেকর্ড মুছবেন?|Delete this bonus or deduction?
এই মাসে পাঠানো + ফি|Sent this month + fees
এই মাসে বাকি|Remaining this month
এই মাসে যোগ হয়েছে|Added this month
এই মাসের খরচ একবার যোগ হয়েছে|This month's expense was added once.
এই মাসের হিসাব|This month's accounts
এই সদস্যের পুরোনো হিসাব আছে। আগে নাম পরিবর্তন করুন, মুছবেন না।|This member has existing records. Rename them instead of deleting them.
এক রসিদে সর্বোচ্চ ৩০টি পণ্য|Up to 30 items per receipt
এককের দাম|Unit price
এখনো কোনো পেমেন্ট নেই।|No payments yet.
এখনো কোনো লেনদেন নেই|No transactions yet
এখনো কোনো লেনদেন নেই। নতুন হিসাব যোগ করে শুরু করুন।|No transactions yet. Add an entry to get started.
এখনো কোনো সদস্য যোগ করেননি|No members added yet
ওয়ালেট ট্রান্সফার|Wallet transfer
ওয়ালেট ট্রান্সফারের চার্জ|Wallet transfer fee
ওয়ালেট তৈরি|Create wallet
ওয়ালেট নির্বাচন করুন|Select wallet
ওয়ালেট সম্পাদনা|Edit wallet
ওয়ালেটে পর্যাপ্ত টাকা নেই। শুরুর ব্যালেন্স পরীক্ষা করুন।|Not enough money in the wallet. Check its opening balance.
ওয়ালেটের তথ্য সঠিক দিন|Enter valid wallet details.
ওয়ালেটের নাম|Wallet name
ওয়ালেটের সীমা পূর্ণ|Wallet limit reached.
কমপক্ষে একটি পণ্য লাগবে|Add at least one item.
কাজ, ছুটি, ওভারটাইম|Work, leave & overtime
কার জন্য খরচ|Who is this expense for?
কার সাথে|With whom?
কাস্টমার, বিল ও বকেয়া|Customers, invoices and outstanding balances
কিস্তি পরিশোধ|Pay installment
কিস্তি পরিশোধের রসিদ|Installment payment receipt
কেনা পণ্যগুলো|Purchased items
কোন ওয়ালেট থেকে টাকা যাবে|Wallet to pay from
কোনো নিয়মিত খরচ নেই|No recurring expenses
খরচ যোগ|Add expense
খরচের খাত|Expense category
খরচের ধরন|Expense type
খাত|Category
খাতভিত্তিক বাজেট|Category budgets
চাপলে ওই মাসে একবার মাত্র লেনদেন তৈরি হবে।|This creates only one transaction for that month.
চার্জ (|Fee (
চালু|On
জমা ও অগ্রগতি|Deposits and progress
টাকা|Amount
টাকা পাঠানোর হিসাব সম্পাদনা|Edit remittance
টাকা, চার্জ ও তারিখ ঠিক করুন|Check the amount, fee and date.
ট্রান্সফার চার্জ|Transfer fee
ডিসকাউন্ট|Discount
ডিসকাউন্ট বিলের চেয়ে বেশি হতে পারে না|Discount cannot exceed the total invoice amount.
ড্যাশবোর্ড সেটিংস|Dashboard settings
তারিখ, প্রাপক, বিনিময় হার ও টাকার পরিমাণ ঠিক করুন|Check the date, recipient, exchange rate and amount.
দেশে টাকা|Remittances
দেশে টাকা পাঠান|Send money home
দেশে টাকা পাঠানোর হিসাব|Remittance history
দোকান|Shop
দোকান / স্থান (ঐচ্ছিক)|Shop or location (optional)
দ্রুত যোগ–বিয়োগ|Quick calculator
ধার–দেনার স্টেটমেন্ট|Debt statement
নগদ নিট পরিবর্তন|Net cash change
নগদ লেনদেনের আয়|Recorded cash income
নগদ লেনদেনের খরচ|Recorded cash spending
নতুন|New
নতুন নিয়মিত খরচ|New recurring expense
নতুন বাজারের হিসাব|New shopping entry
নতুন হিসাব সংরক্ষণ হয়েছে ✓|New entry saved ✓
নমুনা পরিষ্কার|Clear sample data
নাম, টাকা, তারিখ ও ওয়ালেট ঠিক করুন|Check the name, amount, date and wallet.
নিট প্রাপ্য বেতন|Net pay due
নিয়ম চালু হয়েছে|Rule turned on.
নিয়ম বন্ধ হয়েছে|Rule turned off.
নিয়ম সম্পাদনা|Edit rule
নিয়ম সরানো হয়েছে|Rule removed.
নিয়মটি মুছবেন? পুরোনো লেনদেন থাকবে।|Delete this rule? Past transactions will remain.
নিয়মিত|Recurring
নিয়মিত আয়–ব্যয়ের খাতায়ও যুক্ত হবে|This will also be recorded in the main ledger.
নিয়মিত খরচ|Recurring expenses
নিয়মিত বিল|Recurring bills
নিয়মের নাম|Rule name
পছন্দমতো সাজান|Customize
পণ্য ও খরচ|Items and expenses
পণ্য, পরিমাণ ও দাম ঠিক করুন|Check the items, quantities and prices.
পণ্যের নাম|Item name
পদ্ধতি|Method
পরিবার ও পরিকল্পনা|Family & planning
পরিবার, নিয়মিত খরচ, দেশে টাকা|Family, recurring costs and remittances
পরিবারের নতুন খরচ|New family expense
পরিবারের সাম্প্রতিক খরচ|Recent family expenses
পরিমাণ ও তারিখ ঠিক করুন|Check the amount and date.
পরিশোধবিহীন ইনভয়েসটি মুছবেন?|Delete this unpaid invoice?
পাওনা আদায়|Collect payment
পাওনা ও কিস্তি|Receivables and installments
পাঠানো|Sent
পার্টি|Customer or supplier
পুরোনো নমুনা তথ্য রয়েছে। নিজের হিসাব থাকলে আগে ব্যাকআপ নিন।|Sample data exists. Back up first if you have your own records.
পুরোনো সদস্য|Former member
পেমেন্ট আছে, বিল মুছতে পারবেন না|This invoice has payments and cannot be deleted.
পেমেন্ট ও ওয়ালেট হিসাব সংরক্ষিত|Payment and wallet entry saved.
পেমেন্ট ও সংশ্লিষ্ট লেনদেন সংশোধিত|Payment and linked transaction updated.
পেমেন্টটি ওয়ালেটে আয় হিসেবে যোগ হবে।|This payment will be added to the wallet as income.
পেমেন্টটি ওয়ালেটে খরচ হিসেবে কাটা হবে।|This payment will be deducted from the wallet as an expense.
পেমেন্টের ইতিহাস|Payment history
পেমেন্টের তথ্য ঠিক করুন|Check the payment details.
প্রতি পণ্যের নাম, পরিমাণ ও দাম দিন|Enter each item's name, quantity and price.
প্রতিদিনের হাজিরা ফর্মে আলাদা দৈনিক বেতনও দিতে পারবেন। বেতন = কাজের দিন + ওভারটাইম + বোনাস − কর্তন।|You can override the daily rate in an attendance entry. Pay includes wages for days worked, overtime and bonuses, less deductions.
প্রথমে সদস্যের নাম ও সম্পর্ক লিখুন।|Enter the member's name and relationship first.
প্রাপক / নাম|Recipient name
প্রাপক পেয়েছেন (BDT; খালি রাখলে স্বয়ংক্রিয়)|Recipient received (BDT; leave blank to calculate)
প্রাপ্য বেতন ওয়ালেটে জমা হয়েছে ধরে নেওয়া হয়নি। বেতন হাতে পেলে আলাদা আয় যোগ করুন।|Pay due is not treated as money in the wallet. Add an income entry only when you receive it.
প্রিমিয়াম ফাইন্যান্স ড্যাশবোর্ড|Premium finance dashboard
প্রয়োজনীয় ফাংশন বেছে নিন। আপনার আগের সব তথ্য এবং হিসাব অপরিবর্তিত থাকবে।|Choose the tools you need. Existing records will not change.
ফিল্টার ও খোঁজ|Filters & search
বকেয়া / আজকের রিমাইন্ডার|Overdue and today's reminders
বকেয়া দেখুন|View overdue entries
বাংলাদেশে পৌঁছেছে|Received in Bangladesh
বাকি:|Remaining:
বাজারের রসিদ|Shopping receipt
বাজারের হিসাব|Shopping accounts
বাজারের হিসাব সঠিক নয়|Check the shopping entry.
বাসাভাড়া, ইন্টারনেট বা অন্য মাসিক খরচ যোগ করুন।|Add rent, internet or another recurring expense.
বিবরণ|Description
বিবরণ (ঐচ্ছিক)|Description (optional)
বিভাগ|Category
বিল নম্বর|Invoice number
বিল বা নিয়ম তৈরি করলেই টাকা কাটা হবে না। প্রতিবার|Creating a bill or rule does not deduct money. Each time, selecting
বিলের ধরন, পার্টি ও তারিখ ঠিক করুন|Check the invoice type, contact and date.
বিস্তারিত নেই|No details
বেতন ও হাজিরা স্লিপ|Pay and attendance slip
বেতন ক্যালকুলেশন ও সমন্বয়|Pay calculation and adjustments
বেতন সমন্বয়|Pay adjustments
ব্যবসা কেনাকাটা|Business purchases
ব্যবসার হিসাব রিপোর্ট|Business accounts report
ব্যাকআপ ও রিস্টোর|Backup & restore
ব্যালেন্স ও ট্রান্সফার|Balances & transfers
মন্তব্য (ঐচ্ছিক)|Comment (optional)
মাসিক আয়–ব্যয় রিপোর্ট|Monthly income and expense report
মাসিক নির্ধারিত খরচ|Fixed monthly expenses
মাসিক নিয়মিত খরচ|Monthly recurring expenses
মাসের কোন তারিখে|Day of the month
মাসের নেট আয়|Net income for the month
মাসের বাজেট বাকি|Budget left this month
মূল বেতন|Base pay
মোট|Total
মোট ব্যালেন্স|Total balance
মোবাইল ব্যাংক|Mobile banking
যার সাথে|With
যে ওয়ালেট থেকে যাবে|From wallet
যে ওয়ালেটে আসবে|To wallet
যেমন চাল|e.g. Rice
যোগাযোগ সেভ হয়েছে|Contact saved.
রিপোর্ট ও রসিদ|Reports & receipts
রিমাইন্ডার|Reminders
রেফারেন্স|Reference
রেমিট্যান্স|Remittance
রেমিট্যান্স ও সংশ্লিষ্ট খরচ দুটোই মুছবেন?|Delete the remittance and its linked expense?
রেমিট্যান্স ও সংশ্লিষ্ট খরচ মুছে দেওয়া হয়েছে|Remittance and its linked expense deleted.
লেনদেন পাওয়া যায়নি|No transactions found
শুরুর ব্যালেন্স (|Opening balance (
সংস্করণ ১.২ · পুরোনো ডেটা একই JSON স্টোরেজে সংরক্ষিত। পুরোনো হিসাব না মুছে নতুন ওয়ালেট ও ট্রান্সফার যুক্ত হয়েছে।|Version 1.2 kept existing records in the same JSON storage and added wallets and transfers.
সকল লেনদেন|All transactions
সঞ্চয় ও লক্ষ্য রিপোর্ট|Savings and goals report
সঠিক নাম লিখুন|Enter a valid name.
সঠিক সীমা লিখুন|Enter a valid limit.
সঠিকভাবে হিসাব সংরক্ষিত হয়েছে ✓|Entry saved ✓
সদস্য সরানো হয়েছে|Member removed.
সদস্য, তারিখ ও সঠিক পরিমাণ দিন|Enter a member, date and valid amount.
সদস্যভিত্তিক আলাদা হিসাব|Separate accounts by member
সদস্যের নাম দিন|Enter a member's name.
সদস্যের নাম মুছতে চান?|Remove this member?
সম্পন্ন|Complete
সর্বমোট|Grand total
স্মার্ট সার্চ|Smart search
হিসাব পরিচালনা|Manage accounts
হিসাব সফলভাবে সেভ হয়েছে ✓|Entry saved ✓
হিসাব সেভ করা যায়নি|Could not save the entry.
হিসাবের রসিদ|Transaction receipt
৬ মাসের আয়–ব্যয়ের প্রবণতা|Six-month income and spending trend
ℹ️ পুরোনো লেনদেন প্রাথমিকভাবে|ℹ️ Older transactions are initially
✓ সেভ করুন|✓ Save
⬇ PDF রসিদ|⬇ PDF receipt
⬇ বেতন স্লিপ PDF|⬇ Pay slip PDF
＋ আরও পণ্য|＋ More items
＋ বোনাস / কর্তন যোগ|＋ Add bonus or deduction
🎯 বাজেট|🎯 Budget
💳 কিস্তি হিসাব|💳 Installments
📄 মাসিক PDF|📄 Monthly PDF
🔴 কর্তন|🔴 Deduction
🟢 বোনাস|🟢 Bonus
🧾 বেতন স্লিপ|🧾 Pay slip
CSV ফাইল সেভ করার চেষ্টা হয়েছে|Tried to save the CSV.
Hisab Pro · ব্যক্তিগত হিসাব আপনার ডিভাইসে সংরক্ষিত থাকে। নিয়মিত ব্যাকআপ রাখুন।|Hisab Pro · Your records stay on this device. Back them up regularly.
PDF ও মাসিক বিশ্লেষণ|PDF and monthly analysis
PDF ডাউনলোড চেষ্টা হয়েছে। ফোনে না এলে ওয়েব সংস্করণ থেকে PDF সেভ করুন।|Tried to download the PDF. If it does not appear, save it from the web version.
PDF ডাউনলোড শুরু হয়েছে|PDF download started.
PDF তৈরি বা সেভ করা যায়নি|Could not create or save the PDF.
PDF মডিউল পাওয়া যায়নি|The PDF module is unavailable.
PDF শেয়ার করা হয়েছে|PDF shared.
PDF সেভ করা যায়নি; ওয়েব সংস্করণ ব্যবহার করুন|Could not save PDF. Use the web version.
PDF সেভের চেষ্টা হয়েছে; WebView-তে না হলে ওয়েব সংস্করণ ব্যবহার করুন|Tried to save the PDF. If the app cannot save it, use the web version.
`;
 const KNOWN = new Map();
 const canonical = v => v.normalize('NFC').replace(/\s+/g,' ').trim();
 for (const row of source.trim().split('\n')) {
   const mark=row.indexOf('|');
   if (mark>0) KNOWN.set(canonical(row.slice(0,mark)),row.slice(mark+1));
 }
 const bnDigits = s => s.replace(/[০-৯]/g,d => String(d.charCodeAt(0)-2534));
 const monthTokens = [
   ['জানুয়ারি','জানুয়ারি','জানু'],['ফেব্রুয়ারি','ফেব্রুয়ারি','ফেব'],['মার্চ'],['এপ্রিল','এপ্রি'],
   ['মে'],['জুন'],['জুলাই','জুল'],['আগস্ট','আগ'],['সেপ্টেম্বর','সেপ্টে','সেপ্ট','সেপ'],
   ['অক্টোবর','অক্টো','অক্ট'],['নভেম্বর','নভে','নভ'],['ডিসেম্বর','ডিসে','ডিসে.','ডিস']
 ];
 const enMonths = ['January','February','March','April','May','June','July','August','September','October','November','December'];
 const enWeekdays = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 const bnWeekdays = ['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'];
 const monthIndex = x => monthTokens.findIndex(arr => arr.some(m => canonical(m)===canonical(x)));
 const monthFormat = x => {const i=monthIndex(x);return i<0?'':enMonths[i];};
 const dayFormat = x => enWeekdays[bnWeekdays.indexOf(x)]||'';
 const numberPattern = '[০-৯0-9.,]+';
 const amountPattern = '([০-৯0-9.,]+(?:\\s[A-Z]{3})?)';
 const currencyLabel = /^টাকার পরিমাণ\s*\(([A-Z]{3})\)$/;
 const monthLabel = /^(?:([\u0980-\u09FF\u200C\u200D]+), )?(?:([০-৯0-9]{1,2}) )?([\u0980-\u09FF\u200C\u200D.]+)(?:,? ([০-৯0-9]{4}))?(?:;\s*(.+))?$/u;
 const amountLabels = [
   [new RegExp('^'+amountPattern+' বাকি আছে$'),'$1 remaining'],
   [new RegExp('^'+amountPattern+' বকেয়া$'),'$1 outstanding'],
   [new RegExp('^'+amountPattern+' পরিশোধ হয়েছে$'),'$1 paid'],
   [new RegExp('^'+amountPattern+' ছাড়িয়েছে$'),'$1 over the limit'],
   [new RegExp('^সতর্কতা: বাজেটের চেয়ে '+amountPattern+' বেশি খরচ হয়েছে।$'),'Warning: spending is $1 over budget.'],
   [new RegExp('^ভালো চলছে! বাজেটের মধ্যে এখনো '+amountPattern+' আছে।$'),'Looking good! You have $1 left in the budget.']
 ].map(([re,value])=>[new RegExp(re.source.normalize('NFC'),re.flags),value]);
 const countLabels = new Map([
   ['দিন',['day','days']],['ঘণ্টা',['hour','hours']],['টি',['record','records']],['জন',['person','people']],
   ['তারিখ',['day of the month','day of the month']],['মাস',['month','months']]
 ]);
 function translateKnown(s, opts={}) {
   if (typeof s!=='string'||!/[\u0980-\u09ff]/u.test(s)||s.length>620) return s;
   const key=canonical(s);
   let out=KNOWN.get(key);
   if (!out) {
     const color=key.match(/^থিম: (.+)। বদলাতে চাপুন$/);
     const label=key.match(currencyLabel);
     const count=key.match(new RegExp('^('+numberPattern+')\\s*(দিন|ঘণ্টা|টি|জন|মাস)$','u'));
     const date=key.match(monthLabel);
     if (color && KNOWN.has(color[1])) out='Theme: '+KNOWN.get(color[1])+'. Tap to switch.';
     else if (label) out='Amount ('+label[1]+')';
     else if (count) {
       const n=bnDigits(count[1]), names=countLabels.get(count[2]);
       out=n+' '+names[Number(n)===1?0:1];
     } else if (date && monthFormat(date[3]) && (date[2]||date[4]||opts.date)) {
       const weekdays=date[1]?dayFormat(date[1]):'';
       if (!date[1]||weekdays){
         out=(weekdays?weekdays+', ':'')+(date[2]?bnDigits(date[2])+' ':'')+monthFormat(date[3])+(date[4]?' '+bnDigits(date[4]):'');
         if(date[5]){
           const status=KNOWN.get(canonical(date[5]));
           out+= '; '+(status||date[5]);
         }
       }
     } else {
       for(const [re,replacement] of amountLabels){
         if(re.test(key)){out=bnDigits(key.replace(re,replacement));break;}
       }
     }
   }
   if (!out||out===key) return s;
   return (s.match(/^\s*/)||[''])[0]+out+(s.match(/\s*$/)||[''])[0];
 }
 const app=window.HisabProAPI;
 const ROOTS=['#app-main','#bottom-nav','.topbar','#modal-root','#toast','.modal-overlay','.v11-modal','.v12-modal','#v13-modal','#v14-dialog','#v15-dialog','.v13-overlay','.v14-backdrop','.hp15-backdrop'];
 const SCOPES=ROOTS.join(',');
 // The v20 features and v19 prayer/clock have first-party bilingual rendering; don't retranslate them.
 const BOUNDARY=[
   '[data-hp19-localized]','[data-hp19-clock]','.hp19-prayer','[data-hp20-root]','[data-hp20-view]','[data-hisab15]','.hp20-panel','.hp20-root',
   '[data-no-translate]','[translate="no"]','[contenteditable]','textarea','input','script','style','svg',
   '.profile-name','.activity-name','.activity-date','.record-title','.record-subtitle','.record-main','.hp16-entry-title',
   '.v12-record-name','.v12-wallet-info>small','.v14-job-name','.v15-party-name','.hp15-invoice-copy'
 ].join(',');
 const dateSelector='.date-label,.month-strip,.weekday-name,.month-label,.month-title,[class*="month-caption"],[data-date]';
 const saveOrigin=new WeakMap(), attrOrigin=new WeakMap();
 const ATTRS=['aria-label','title','placeholder','alt'];
 const NODE_E=1,NODE_T=3;
 function ownLang() {return window.HisabLanguage14?.language === 'en' ? 'en' : 'bn';}
 function protectedStrings(){
   // Respect exact user-entered captions, including captions equal to a built-in UI label.
   const out=new Set(), pick=['profile','transactions','attendance','debts','bills','goals','wallets','transfers','familyMembers','recurringRules','remittances','jobs','salaryAdvances','businessParties','businessInvoices','debtPayments','savingMovements'];
   const userKeys=['name','title','note','recipient','party','reference','category','relation','number','phone','address','memo'];
   const state=app?.state?.();
   let visited=0;
   function add(v){
     if (!v||typeof v!=='object'||++visited>30000)return;
     if(Array.isArray(v)){for(const row of v){if(visited>=30000)break;add(row);}return;}
     for (const k of userKeys) if(typeof v[k]==='string'&&v[k].trim())out.add(canonical(v[k]));
     add(v.items);add(v.marketItems);add(v.payments);
   }
   if(state)for(const key of pick)add(state[key]);
   return out;
 }
 function eligible(el){
   if(!el)return false;
   // Text-bearing inputs are excluded, but known placeholders/labels are still translatable.
   return !el.closest(BOUNDARY);
 }
 function selfEligibleAttr(el,name){
   if(!el||el.closest('[data-hp19-localized],[data-hp20-root],[data-no-translate],[translate="no"]'))return false;
   if(el.matches('textarea,input')) return (name==='placeholder'||name==='aria-label') && !el.parentElement?.closest(BOUNDARY);
   return eligible(el);
 }
 function protectSet(names, value, el, option=false){
   const key=canonical(value);
   if(!names.has(key))return false;
   // These classes contain app-generated date/weekday labels; collision with a saved name should not block them.
   if(!option && el.matches('.weekday-name,.month-strip > strong,.day-name'))return false;
   return true;
 }
 function localizeText(node,names,english){
   const e=node.parentElement;
   if(!eligible(e))return;
   const current=node.nodeValue;
   const prev=saveOrigin.get(node);
   if(!english){
     if(prev?.to===current){node.nodeValue=prev.from;saveOrigin.delete(node);}
     return;
   }
   if(!current||prev?.to===current||protectSet(names,current,e,e.tagName==='OPTION'))return;
   // An <option> without explicit value submits its label. NEVER touch an implicit option.
   if(e.tagName==='OPTION'&&!e.hasAttribute('value'))return;
   const to=translateKnown(current,{date:!!e.closest(dateSelector)});
   if(to&&to!==current){saveOrigin.set(node,{from:current,to});node.nodeValue=to;}
 }
 function localizeAttrs(el,names,english){
   let prev=attrOrigin.get(el);
   for(const a of ATTRS){
     if(!selfEligibleAttr(el,a)||!el.hasAttribute(a))continue;
     const v=el.getAttribute(a);
     if(!english){
       if(prev?.[a]?.to===v){el.setAttribute(a,prev[a].from);delete prev[a];}
       continue;
     }
     if(!v||prev?.[a]?.to===v||protectSet(names,v,el))continue;
     const to=translateKnown(v,{date:!!el.closest(dateSelector)});
     if(to&&to!==v){
       if(!prev){prev={};attrOrigin.set(el,prev);}
       prev[a]={from:v,to};
       el.setAttribute(a,to);
     }
   }
 }
 function scope(target,names,english){
   if(!target||target.isConnected===false)return;
   if(target.nodeType===NODE_T){localizeText(target,names,english);return;}
   if(target.nodeType!==NODE_E)return;
   localizeAttrs(target,names,english);
   if(!eligible(target))return;
   for(const el of target.querySelectorAll('[aria-label],[title],[placeholder],[alt]'))localizeAttrs(el,names,english);
   const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);
   while(walker.nextNode())localizeText(walker.currentNode,names,english);
 }
 let lastLang;
 function refresh(){
   const language=ownLang();
   if(language!=='en'&&lastLang!=='en'){lastLang=language;return;}
   lastLang=language;
   const names=language==='en'?protectedStrings():null;
   document.querySelectorAll(SCOPES).forEach(el=>scope(el,names,language==='en'));
 }
 window.HisabLocale15={
   t:(bn,en)=>ownLang()==='en'?en:bn,
   get language(){return ownLang();},
   translateKnown,
   refresh
 };
 const hook=window.HisabProV17;
 if(hook?.onRender){
   const previous=hook.onRender;
   hook.onRender=function(...args){const value=previous.apply(this,args);refresh();return value;};
 }
 // Extend language to legacy, app-owned synchronous dialogs; unknown/caller text is unchanged.
 const confirm15=window.confirm;
 if(typeof confirm15==='function')window.confirm=function(message){
   const text=ownLang()==='en'&&typeof message==='string' ? translateKnown(message) : message;
   return confirm15.call(window,text);
 };
 const pending=new Set();
 let scheduled=false;
 function isOwnChange(r) {
   if(r.type==='characterData')return saveOrigin.get(r.target)?.to===r.target.nodeValue;
   if(r.type==='attributes')return attrOrigin.get(r.target)?.[r.attributeName]?.to===r.target.getAttribute(r.attributeName);
   return false;
 }
 const watch=new MutationObserver(records=>{
   if(ownLang()!=='en')return;
   for(const r of records){
     if(isOwnChange(r))continue;
     const node=r.target, parent=node.nodeType===NODE_E?node:node.parentElement;
     if(parent?.closest(BOUNDARY)&&r.type!=='attributes')continue;
     if(r.type==='childList'){
       if(parent?.closest(SCOPES)){
         for(const a of r.addedNodes)pending.add(a);
       } else {
         for(const a of r.addedNodes){
           if(a.nodeType!==NODE_E)continue;
           if(a.matches(SCOPES))pending.add(a);
           for(const el of a.querySelectorAll(SCOPES))pending.add(el);
         }
       }
     } else if(parent?.closest(SCOPES))pending.add(node);
   }
   if(!pending.size||scheduled)return;
   scheduled=true;
   requestAnimationFrame(()=>{
     scheduled=false;
     const nodes=[...pending];pending.clear();
     if(ownLang()!=='en')return;
     const names=protectedStrings();
     for(const el of nodes)scope(el,names,true);
   });
 });
 if(document.body)watch.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
 refresh();
})();
