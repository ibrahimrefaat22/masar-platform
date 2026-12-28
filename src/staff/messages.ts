const TEXT: Record<string, [ar: string, en: string]> = {
  offline: ['النت مقطوع. راجعه وجرّب تاني.', 'You are offline. Check your connection and try again.'],
  wrong_sign_in: ['الاسم أو الباسورد مش مظبوط.', 'The name or password is not right.'],
  slow_down: ['محاولات كتير. استنى دقيقة وجرّب تاني.', 'Too many attempts. Wait a minute and try again.'],
  not_allowed: ['حسابك مالوش صلاحية لده.', 'Your account is not allowed to do this.'],
  wrong_type: [
    'نوع الملف مش مناسب. السلايدز صور، والباقي PDF.',
    'Wrong file type. Slides are pictures, the rest are PDF.',
  ],
  too_large: [
    'الملف كبير. الحد 4 MB للصورة و20 MB للـPDF.',
    'The file is too large. Limits: 4 MB for a picture, 20 MB for a PDF.',
  ],
  too_many: ['80 صورة بالكتير في المرة.', '80 pictures at most.'],
  one_file: ['هنا ملف PDF واحد بس.', 'Only one PDF goes here.'],
  login_taken: ['الاسم ده مستخدم لحساب تاني.', 'Another account uses this name.'],
  bad_login: [
    'اكتب رقم موبايل، أو اسم بالإنجليزي من 3 حروف على الأقل.',
    'Use a mobile number, or an English name of at least 3 letters.',
  ],
  short_password: ['الباسورد لازم 10 حروف أو أكتر.', 'The password needs at least 10 characters.'],
  long_password: ['الباسورد طويل. قصّره شوية أو اكتبه بالإنجليزي.', 'The password is too long. Shorten it.'],
  staff_incomplete: ['اكتب الاسم كامل.', 'Write the full name.'],
  own_account: ['ما ينفعش توقف حسابك أو تغيّر دوره.', 'You cannot stop your own account or change its role.'],
  course_incomplete: [
    'الكورس ما يتنشرش من غير السن والسعرين. راجع الخانات.',
    'A course needs its ages and both prices before it is published. Check the fields.',
  ],
  password_unchanged: [
    'البيانات اتحفظت، بس الباسورد ما اتغيّرش. جرّب تاني.',
    'The details were saved, but the password did not change. Try again.',
  ],
  bad_place: ['رقم الوحدة والدرس من 1 لـ 99.', 'The unit and lesson numbers go from 1 to 99.'],
  lesson_has_files: [
    'فيه ملفات اترفعت هنا قبل كده، فما ينفعش يتمسح.',
    'Files were uploaded here before, so it cannot be deleted.',
  ],
  no_lesson: ['الدرس ده مش موجود. حمّل الصفحة تاني.', 'This lesson does not exist. Load the page again.'],
  no_version: ['النسخة دي اتمسحت. حمّل الصفحة تاني.', 'This version was removed. Load the page again.'],
  wrong_kind: ['الملف ده مالوش مكان هنا.', 'This file has no place here.'],
  storage_limit: [
    'التخزين مش بيقبل ملفات دلوقتي. لو رفعت كتير النهارده، كمّل بكره.',
    'The storage takes no more files now. If you uploaded many today, go on tomorrow.',
  ],
  database_unavailable: [
    'السيرفر مش بيرد. جرّب تاني بعد شوية.',
    'The server does not answer. Try again in a while.',
  ],
  sign_in_unavailable: [
    'الدخول واقف دلوقتي. جرّب تاني بعد شوية.',
    'Sign-in is not working now. Try again in a while.',
  ],
  lesson_exists: [
    'الدرس ده موجود في الترم ده. افتحه من وحدته.',
    'This lesson is already in this term. Open it from its unit.',
  ],
  lesson_incomplete: [
    'راجع اللينك. لازم يكون لينك Google Form.',
    'Check the link. It must be a Google Form link.',
  ],
  course_exists: ['اللينك ده مستخدم لكورس تاني. غيّره.', 'Another course uses this link. Change it.'],
  storage_full: [
    'مساحة المتصفح خلصت. فضّي مساحة وجرّب تاني.',
    'The browser is out of space. Free some and try again.',
  ],
};
export const explain = (error: unknown): [string, string] =>
  TEXT[error instanceof Error ? error.message : ''] ?? [
    'حصلت مشكلة. جرّب تاني.',
    'Something went wrong. Try again.',
  ];
