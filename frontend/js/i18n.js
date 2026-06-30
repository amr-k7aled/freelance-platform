// ============================================================
// INTERNATIONALIZATION (EN + AR)
// ============================================================
const translations = {
  en: {
    // Nav
    dashboard: 'Dashboard', jobs: 'Jobs', freelancers: 'Freelancers',
    applications: 'Applications', payments: 'Payments', ratings: 'Ratings',
    users: 'Users', analytics: 'Analytics', settings: 'Settings',
    aiAssistant: 'AI Assistant', profile: 'My Profile', logout: 'Logout',
    myJobs: 'My Jobs', myApplications: 'My Applications', myPayments: 'My Payments',
    mySkills: 'My Skills',

    // Auth
    login: 'Login', register: 'Register', email: 'Email Address',
    password: 'Password', username: 'Username', firstName: 'First Name',
    lastName: 'Last Name', nationality: 'Nationality', role: 'Account Type',
    client: 'Client', freelancer: 'Freelancer', admin: 'Admin',
    loginBtn: 'Login to Account', registerBtn: 'Create Account',
    noAccount: "Don't have an account?", hasAccount: 'Already have an account?',
    experience: 'Experience & Bio',

    // Jobs
    postJob: 'Post a Job', editJob: 'Edit Job', deleteJob: 'Delete Job',
    jobTitle: 'Job Title', description: 'Description', budget: 'Budget ($)',
    deadline: 'Deadline', status: 'Status', skills: 'Required Skills',
    open: 'Open', in_progress: 'In Progress', completed: 'Completed', cancelled: 'Cancelled',
    searchJobs: 'Search jobs...', filterStatus: 'Filter by status',
    minBudget: 'Min Budget', maxBudget: 'Max Budget', apply: 'Apply Now',
    viewJob: 'View Details', noJobs: 'No jobs found',

    // Applications
    pending: 'Pending', accepted: 'Accepted', rejected: 'Rejected',
    accept: 'Accept', reject: 'Reject', applied: 'Applied',
    noApplications: 'No applications yet',

    // Payments
    makePayment: 'Make Payment', payMethod: 'Payment Method',
    amount: 'Amount', commission: 'Platform Commission (10%)',
    payStatus: 'Payment Status', completed2: 'Completed', failed: 'Failed',
    creditCard: 'Credit Card', paypal: 'PayPal', bankTransfer: 'Bank Transfer',

    // Ratings
    rateFreelancer: 'Rate Freelancer', stars: 'Stars', comment: 'Comment',
    submitRating: 'Submit Rating', noRatings: 'No ratings yet',
    avgRating: 'Average Rating',

    // KPIs
    totalUsers: 'Total Users', totalJobs: 'Total Jobs',
    totalRevenue: 'Total Revenue', totalApplications: 'Total Applications',
    openJobs: 'Open Jobs', completedJobs: 'Completed Jobs',
    totalClients: 'Total Clients', totalFreelancers: 'Total Freelancers',
    totalRatings: 'Total Ratings', totalCommission: 'Commission Earned',

    // AI
    askAnything: 'Ask anything about your platform...', send: 'Send',
    aiThinking: 'AI is thinking...', aiGreet: 'Hello! I\'m your AI assistant. Ask me about platform analytics, user activity, or any insights!',
    analyze: 'Analyze Data',

    // Common
    save: 'Save Changes', cancel: 'Cancel', delete: 'Delete', edit: 'Edit',
    view: 'View', search: 'Search', filter: 'Filter', reset: 'Reset',
    loading: 'Loading...', error: 'An error occurred', success: 'Success',
    confirm: 'Confirm', close: 'Close', addSkill: 'Add Skill',
    noData: 'No data available', by: 'By', on: 'on',
    actions: 'Actions', name: 'Name', date: 'Date', type: 'Type',
    all: 'All', darkMode: 'Dark Mode', lightMode: 'Light Mode',
    arabic: 'عربي', english: 'English',
    hiUser: 'Welcome back',
  },

  ar: {
    // Nav
    dashboard: 'لوحة التحكم', jobs: 'الوظائف', freelancers: 'المستقلون',
    applications: 'الطلبات', payments: 'المدفوعات', ratings: 'التقييمات',
    users: 'المستخدمون', analytics: 'التحليلات', settings: 'الإعدادات',
    aiAssistant: 'مساعد الذكاء الاصطناعي', profile: 'ملفي الشخصي', logout: 'تسجيل الخروج',
    myJobs: 'وظائفي', myApplications: 'طلباتي', myPayments: 'مدفوعاتي',
    mySkills: 'مهاراتي',

    // Auth
    login: 'تسجيل الدخول', register: 'إنشاء حساب', email: 'البريد الإلكتروني',
    password: 'كلمة المرور', username: 'اسم المستخدم', firstName: 'الاسم الأول',
    lastName: 'اسم العائلة', nationality: 'الجنسية', role: 'نوع الحساب',
    client: 'عميل', freelancer: 'مستقل', admin: 'مدير',
    loginBtn: 'تسجيل الدخول', registerBtn: 'إنشاء الحساب',
    noAccount: 'ليس لديك حساب؟', hasAccount: 'لديك حساب بالفعل؟',
    experience: 'الخبرة والسيرة الذاتية',

    // Jobs
    postJob: 'نشر وظيفة', editJob: 'تعديل الوظيفة', deleteJob: 'حذف الوظيفة',
    jobTitle: 'عنوان الوظيفة', description: 'الوصف', budget: 'الميزانية ($)',
    deadline: 'الموعد النهائي', status: 'الحالة', skills: 'المهارات المطلوبة',
    open: 'متاحة', in_progress: 'قيد التنفيذ', completed: 'مكتملة', cancelled: 'ملغاة',
    searchJobs: 'ابحث عن وظيفة...', filterStatus: 'تصفية حسب الحالة',
    minBudget: 'أقل ميزانية', maxBudget: 'أعلى ميزانية', apply: 'تقدم الآن',
    viewJob: 'عرض التفاصيل', noJobs: 'لا توجد وظائف',

    // Applications
    pending: 'قيد الانتظار', accepted: 'مقبول', rejected: 'مرفوض',
    accept: 'قبول', reject: 'رفض', applied: 'تم التقديم',
    noApplications: 'لا توجد طلبات بعد',

    // Payments
    makePayment: 'سداد المبلغ', payMethod: 'طريقة الدفع',
    amount: 'المبلغ', commission: 'عمولة المنصة (10%)',
    payStatus: 'حالة الدفع', completed2: 'مكتملة', failed: 'فشلت',
    creditCard: 'بطاقة ائتمانية', paypal: 'باي بال', bankTransfer: 'تحويل بنكي',

    // Ratings
    rateFreelancer: 'تقييم المستقل', stars: 'النجوم', comment: 'التعليق',
    submitRating: 'إرسال التقييم', noRatings: 'لا توجد تقييمات بعد',
    avgRating: 'متوسط التقييم',

    // KPIs
    totalUsers: 'إجمالي المستخدمين', totalJobs: 'إجمالي الوظائف',
    totalRevenue: 'إجمالي الإيرادات', totalApplications: 'إجمالي الطلبات',
    openJobs: 'الوظائف المتاحة', completedJobs: 'الوظائف المكتملة',
    totalClients: 'إجمالي العملاء', totalFreelancers: 'إجمالي المستقلين',
    totalRatings: 'إجمالي التقييمات', totalCommission: 'العمولة المكتسبة',

    // AI
    askAnything: 'اسألني عن منصتك...', send: 'إرسال',
    aiThinking: 'الذكاء الاصطناعي يفكر...', aiGreet: 'مرحباً! أنا مساعدك الذكي. اسألني عن تحليلات المنصة أو نشاط المستخدمين!',
    analyze: 'تحليل البيانات',

    // Common
    save: 'حفظ التغييرات', cancel: 'إلغاء', delete: 'حذف', edit: 'تعديل',
    view: 'عرض', search: 'بحث', filter: 'تصفية', reset: 'إعادة تعيين',
    loading: 'جاري التحميل...', error: 'حدث خطأ', success: 'نجاح',
    confirm: 'تأكيد', close: 'إغلاق', addSkill: 'إضافة مهارة',
    noData: 'لا توجد بيانات', by: 'بواسطة', on: 'في',
    actions: 'الإجراءات', name: 'الاسم', date: 'التاريخ', type: 'النوع',
    all: 'الكل', darkMode: 'الوضع الداكن', lightMode: 'الوضع الفاتح',
    arabic: 'عربي', english: 'English',
    hiUser: 'مرحباً بعودتك',
  }
};

class I18n {
  constructor() { this.lang = localStorage.getItem('fm_lang') || 'en'; }
  t(key) { return translations[this.lang][key] || key; }
  setLang(lang) {
    this.lang = lang;
    localStorage.setItem('fm_lang', lang);
    document.documentElement.lang = lang;
    document.body.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      el.textContent = this.t(key);
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => {
      el.placeholder = this.t(el.getAttribute('data-i18n-ph'));
    });
  }
  init() { this.setLang(this.lang); }
}

window.i18n = new I18n();
