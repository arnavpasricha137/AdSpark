import type { BusinessProfile, Campaign } from '../types/campaign';

export const SAMPLE_NASHIK_BUSINESS: BusinessProfile = {
  id: 'sample-sahyadri-nashik',
  ownerId: 'sample',
  businessName: 'Sahyadri Scholars Academy',
  category: 'Coaching & Education',
  city: 'Nashik',
  state: 'Maharashtra',
  locality: 'College Road & Gangapur Road',
  targetAudience:
    'Class 10, 11, and 12 Science students and their parents in Nashik preparing for MHT-CET, NEET, and JEE Main',
  primaryOffer:
    'Small-batch 2-Year Integrated NEET/JEE/MHT-CET Coaching with weekly parent progress reports and daily doubt counters',
  monthlyBudgetInr: 25000,
  preferredLanguages: ['English', 'Marathi', 'Hinglish'],
  brandTone: 'Trustworthy & Academic',
  whatsappOrPhone: '+91 98220 00000 (Sample)',
  websiteOrInstagram: '@sahyadrischolars.nashik (Sample)',
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-10T11:30:00.000Z',
  isSample: true,
};

export const SAMPLE_NASHIK_CAMPAIGN: Campaign = {
  id: 'sample-nashik-admissions-2027',
  ownerId: 'sample',
  businessId: 'sample-sahyadri-nashik',
  title: 'MHT-CET & NEET 2027 Early Batch Admissions — Nashik (Sample)',
  objective: 'Admissions & Enquiries',
  status: 'approved',
  generationMode: 'sample',
  isSample: true,
  budgetInr: 18000,
  durationDays: 14,
  locationFocus: 'College Road, Gangapur Road, Indira Nagar & Panchavati (8 km radius, Nashik)',
  languageStyle: 'English + Marathi Touch',
  offerHighlight: 'Free Diagnostic Scholarship Test + Up to 40% Tuition Fee Waiver for Early Batch',
  previewImageUrl: '/src/assets/images/nashik_coaching_classroom_1797328853074.jpg',
  strategy: {
    summary:
      'A 14-day hyper-local admissions sprint targeting Nashik Science-stream parents and Class 10-12 students around College Road and Gangapur Road. Uses Meta Instant Lead Forms paired with Click-to-WhatsApp ads to fill seats for Sunday morning Free Diagnostic Scholarship Test sessions.',
    positioningAngle:
      'Differentiate from overcrowded 120-student coaching halls by leading with a strict 35-student batch cap, dedicated NCERT-first Physics/Chemistry faculty, and weekly Marathi/English parent mentorship check-ins.',
    funnelPlan:
      'Days 1-4: Hyper-local awareness reels addressing board-vs-entrance exam stress among Nashik families. Days 5-10: High-intent Meta Lead Form + Click-to-WhatsApp ads promoting the Sunday Free Diagnostic Scholarship Test. Days 11-14: Warm retargeting of video viewers and page engagers with campus tour clips and seat-closing reminders.',
    budgetSplit:
      'Total planned ₹18,000 over 14 days (~₹1,285/day): 60% (₹10,800) to Cold Prospecting (Parents 38-52 + Students 15-18 across 8 km Nashik radius), 25% (₹4,500) to Click-to-WhatsApp Scholarship Test registration, and 15% (₹2,700) to Warm Retargeting.',
    kpiTargets:
      'Planning benchmarks (indicative estimates only, not live analytics): aim for 1.6%+ CTR on local video ads, parent counselling callback within 15 minutes of form submission, and 35%+ test-slot attendance confirmation via WhatsApp reminders.',
  },
  audienceAnalysis: {
    primaryPersona:
      'Nashik parents (ages 38-52, salaried professionals, doctors, engineers, and local business owners) seeking disciplined, transparent NEET/JEE/MHT-CET coaching close to home without sending their child to Pune or Kota.',
    demographics:
      'Geo-fence: 8 km around College Road & Gangapur Road (covering Indira Nagar, Canada Corner, Tidke Colony, Panchavati). Peak mobile activity: 7:30-9:00 AM and 8:00-10:30 PM IST on Android devices.',
    painPoints: [
      'Fear of children getting lost in massive 100+ student coaching batches with zero individual doubt clearing',
      'Difficulty balancing Maharashtra HSC/CBSE board exams alongside NEET, JEE Main, and MHT-CET preparation',
      'High cost and emotional stress of relocating teenagers to Pune or Kota hostels',
      'Lack of transparent weekly attendance and mock-test score updates for parents',
    ],
    metaTargetingInterests: [
      'Parents with teenagers (13-17 years)',
      'NEET / JEE / MHT-CET Preparation',
      'Maharashtra State Board & CBSE Education',
      'Nashik Local Schools & Junior Colleges',
      'Science & Medical Career Guidance',
      'Educational Counselling & Scholarships',
    ],
    localHooks: [
      'Open with "Nashik parents of Class 10 & 11 Science students" in the first 2 seconds',
      'Highlight walking distance from College Road & Gangapur Road bus routes',
      'Include a short Marathi reassurance line ("Pratyek vidyarthyakade vaiyaktik laksha") for strong parent trust',
    ],
  },
  facebookAds: [
    {
      variantName: 'Variant A — Parent Trust & Small Batch Cap',
      primaryText:
        'Nashik parents: Is your child entering Class 11 or 12 Science this year?\n\nBig 120-student classrooms often leave quiet students behind. At Sahyadri Scholars Academy (College Road, Nashik), we cap every NEET, JEE & MHT-CET batch at 35 students—with daily doubt counters and weekly parent score reports.\n\nRegister for Sunday\'s Free Diagnostic Scholarship Test and unlock up to 40% tuition fee waiver for the 2027 Early Batch.\n\nTap "Send WhatsApp Message" to receive the syllabus & test timing on your phone.',
      headline: 'Free NEET / MHT-CET Scholarship Test — Nashik',
      description: '35-student batch cap on College Road. Book Sunday slot.',
      cta: 'Send WhatsApp Message',
      creativeBrief:
        'Clean classroom photograph showing focused Nashik students in a sunlit 35-seat batch with faculty mentoring at the whiteboard. Top strip text: "College Road, Nashik | Max 35 Students/Batch".',
    },
    {
      variantName: 'Variant B — Stay in Nashik, Prepare Like Toppers',
      primaryText:
        'Quality NEET & JEE guidance without leaving Nashik.\n\nWhy send your child away to stressful hostel life when structured NCERT mastery, weekly OMR mock tests, and personal mentorship are available right on Gangapur Road?\n\nPratyek vidyarthyakade vaiyaktik laksha — register for our Free Academic Assessment & Scholarship Test this Sunday (10 AM).\n\nLimited 35 seats per batch. Click "Sign Up" to reserve your student\'s hall ticket.',
      headline: 'Top-Tier JEE & NEET Prep in Nashik',
      description: 'Up to 40% scholarship on 2027 Early Batch fees.',
      cta: 'Sign Up',
      creativeBrief:
        '3-card carousel: Slide 1 = "Small 35-Seat Batches"; Slide 2 = "Weekly Parent Report on WhatsApp"; Slide 3 = "Sunday Free Scholarship Test — Register Now".',
    },
    {
      variantName: 'Variant C — Warm Retargeting (Last Seats)',
      primaryText:
        'Still deciding on the right Science coaching institute in Nashik?\n\nBring your child for a 1-on-1 academic diagnostic session + Free Scholarship Test at Sahyadri Scholars Academy, College Road this weekend.\n\nMeet our Physics, Chemistry & Biology faculty in person, review our weekly test planner, and get clear answers before taking admission.\n\nTap "Book Now" to block your parent counselling slot.',
      headline: 'Visit Our College Road Campus This Sunday',
      description: 'Free diagnostic test + 1-on-1 parent counselling.',
      cta: 'Book Now',
      creativeBrief:
        '20-second vertical reel of the Academic Director speaking calmly in English + Marathi inside the classroom, with clear subtitles and a campus landmark card at the end.',
    },
  ],
  socialCaptions: [
    {
      platform: 'Instagram Feed / Reel',
      tone: 'Trustworthy & Academic',
      caption:
        'Strong entrance exam ranks are built on daily clarity—not crowded back benches.\n\nAdmissions are open for our 2027 Early Batches (NEET · JEE Main · MHT-CET) at Sahyadri Scholars Academy, College Road, Nashik.\n\nBatch size capped at 35 students\nWeekly OMR & CBT mock tests\nDirect parent progress reports every Saturday\n\nBook your seat for Sunday\'s Free Diagnostic Scholarship Test (up to 40% fee waiver). DM "NASHIK" and we will send your registration link immediately.',
      firstComment:
        'Campus: Near BYK Signal, College Road, Nashik. Call or WhatsApp our academic desk for Sunday test timings.',
    },
    {
      platform: 'Facebook Local Page',
      tone: 'Warm Parent-Focused',
      caption:
        'Namaskar Nashik Parents!\n\nTransitioning from Class 10 Boards to Class 11 Science is a big leap for every student. Join us this Sunday at 10:00 AM at Sahyadri Scholars Academy (College Road & Gangapur Road) for our Free Diagnostic Scholarship Test and Parent Orientation Session.\n\nLearn how our 35-student batches balance HSC/CBSE Boards with MHT-CET, NEET, and JEE Main without burnout.\n\nComment "SCHOLARSHIP" below or message us on WhatsApp to reserve a seat.',
      firstComment:
        'Students appearing for Class 10 Boards or entering Class 12 Science are both eligible for the diagnostic test.',
    },
    {
      platform: 'WhatsApp Broadcast / Status',
      tone: 'Direct & Actionable',
      caption:
        'Sahyadri Scholars Academy, Nashik — 2027 Early Batch Update:\n\nSunday Free Diagnostic Scholarship Test (10:00 AM, College Road Campus). Eligible students receive a detailed subject-strength report + up to 40% tuition scholarship.\n\nReply "TEST" here to get the 1-minute registration form and sample syllabus PDF.',
      firstComment:
        'Share on WhatsApp Status at 8:30 AM IST on Thursday and Saturday with a single crisp poster image.',
    },
  ],
  hashtags: [
    '#Nashik',
    '#NashikStudents',
    '#NashikParents',
    '#CollegeRoadNashik',
    '#GangapurRoadNashik',
    '#MHTCET2027',
    '#NEETNashik',
    '#JEENashik',
    '#NashikCoaching',
    '#MaharashtraHSC',
    '#Class11Science',
    '#SahyadriScholars',
    '#NashikEducation',
    '#StudyInNashik',
    '#MHTCETPrep',
  ],
  contentCalendar: [
    {
      day: 'Day 1 (Monday)',
      theme: 'Scholarship Test Announcement',
      format: 'Instagram Reel + Facebook Video (25 sec)',
      bestTimeIst: '8:00 PM IST',
      hook: 'Nashik Class 10 & 11 Science parents: 1 test this Sunday can map your child\'s next 2 years.',
      captionIdea:
        'Announce the Sunday Free Diagnostic Scholarship Test at College Road campus and highlight up to 40% fee waiver.',
      cta: 'DM "TEST" or tap Send WhatsApp Message',
    },
    {
      day: 'Day 2 (Tuesday)',
      theme: 'Inside a 35-Student Classroom',
      format: '4-Slide Photo Carousel',
      bestTimeIst: '1:15 PM IST',
      hook: 'Why we strictly cap every NEET & MHT-CET classroom at 35 students.',
      captionIdea:
        'Compare individual doubt-clearing time in a 35-seat batch vs a 120-seat hall using clean, honest study-habit points.',
      cta: 'Save and share with a fellow Nashik parent',
    },
    {
      day: 'Day 3 (Wednesday)',
      theme: 'Boards vs Entrance Exam Myth-Buster',
      format: 'Faculty Tip Reel (30 sec, English + Marathi)',
      bestTimeIst: '8:15 PM IST',
      hook: 'Can students score 90%+ in Maharashtra HSC Boards AND crack MHT-CET together?',
      captionIdea:
        'Physics faculty breaks down a realistic weekly timetable balancing NCERT concepts, board derivations, and MCQ speed.',
      cta: 'Comment "PLANNER" for our free weekly study timetable PDF',
    },
    {
      day: 'Day 4 (Thursday)',
      theme: 'Weekly Parent Reporting Walkthrough',
      format: 'Clean Graphic + WhatsApp Status',
      bestTimeIst: '9:00 AM IST',
      hook: 'No end-of-year surprises: What Nashik parents receive on WhatsApp every Saturday.',
      captionIdea:
        'Show a sample blank format of the weekly attendance + chapter-wise accuracy report sent to parents.',
      cta: 'Tap Sign Up to book a campus walkthrough',
    },
    {
      day: 'Day 5 (Friday)',
      theme: 'Campus Landmark & Doubt-Counter Tour',
      format: '15-Second Walk-Through Reel',
      bestTimeIst: '6:45 PM IST',
      hook: '2 minutes from BYK Signal, College Road — come see our afternoon doubt counter.',
      captionIdea:
        'Show the library reading zone, doubt desk, and easy pick-up/drop-off area on College Road.',
      cta: 'Click Get Directions or message us for weekend timings',
    },
    {
      day: 'Day 6 (Saturday)',
      theme: '24-Hour Scholarship Test Reminder',
      format: 'Instagram Stories + Facebook Post + WhatsApp Status',
      bestTimeIst: '10:30 AM IST',
      hook: 'Tomorrow at 10:00 AM: Hall tickets closing at 7 PM tonight for our Nashik Diagnostic Test.',
      captionIdea:
        'Share a checklist of what students should bring (pen, school ID, parent optional for orientation) and test duration.',
      cta: 'WhatsApp "SEAT" to confirm your child\'s roll number',
    },
    {
      day: 'Day 7 (Sunday)',
      theme: 'Post-Test Parent Orientation & Next Week Batch Info',
      format: 'Community Post + Evening Reel',
      bestTimeIst: '6:00 PM IST',
      hook: 'Thank you Nashik families! Missed today\'s diagnostic test? Mid-week assessment slots are open.',
      captionIdea:
        'Share highlights from the parent orientation Q&A and invite families who missed Sunday to book a Tuesday/Wednesday assessment.',
      cta: 'Tap Book Now for a 1-on-1 counselling slot',
    },
  ],
  operatorNotes:
    'Sample Campaign Data — Preloaded for Sahyadri Scholars Academy (Nashik). Use this to explore AdSpark AI or duplicate it into your own editable Draft.',
  externalPublishNote: '',
  createdAt: '2026-12-05T10:15:00.000Z',
  updatedAt: '2026-12-10T14:20:00.000Z',
};
