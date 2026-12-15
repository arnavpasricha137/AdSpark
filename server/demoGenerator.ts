export interface BusinessInput {
  businessName: string;
  category: string;
  city: string;
  state: string;
  locality: string;
  targetAudience: string;
  primaryOffer: string;
  monthlyBudgetInr: number;
  preferredLanguages: string[];
  brandTone: string;
  whatsappOrPhone: string;
  websiteOrInstagram: string;
}

export interface CampaignBriefInput {
  title: string;
  objective: string;
  budgetInr: number;
  durationDays: number;
  locationFocus: string;
  languageStyle: string;
  offerHighlight: string;
  additionalNotes?: string;
}

export interface GeneratedCampaignContent {
  strategy: {
    summary: string;
    positioningAngle: string;
    funnelPlan: string;
    budgetSplit: string;
    kpiTargets: string;
  };
  audienceAnalysis: {
    primaryPersona: string;
    demographics: string;
    painPoints: string[];
    metaTargetingInterests: string[];
    localHooks: string[];
  };
  facebookAds: {
    variantName: string;
    primaryText: string;
    headline: string;
    description: string;
    cta: string;
    creativeBrief: string;
  }[];
  socialCaptions: {
    platform: string;
    tone: string;
    caption: string;
    firstComment: string;
  }[];
  hashtags: string[];
  contentCalendar: {
    day: string;
    theme: string;
    format: string;
    bestTimeIst: string;
    hook: string;
    captionIdea: string;
    cta: string;
  }[];
}

function slugTag(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, '');
}

export function buildDemoCampaign(
  business: BusinessInput,
  brief: CampaignBriefInput
): GeneratedCampaignContent {
  const city = business.city.trim() || 'Nashik';
  const locality = business.locality.trim() || `${city} Central`;
  const name = business.businessName.trim() || 'Your Local Business';
  const offer = brief.offerHighlight.trim() || business.primaryOffer.trim() || 'Free Consultation & Introductory Offer';
  const dailyBudget = Math.max(150, Math.round(brief.budgetInr / Math.max(1, brief.durationDays)));
  const prospectingPct = 65;
  const retargetingPct = 35;
  const contactLine = business.whatsappOrPhone.trim()
    ? `WhatsApp or call ${business.whatsappOrPhone.trim()}`
    : `Send us a WhatsApp message today`;

  const cityTag = slugTag(city) || 'IndiaLocal';
  const bizTag = slugTag(name).slice(0, 24) || 'LocalBusiness';
  const catTag = slugTag(business.category.split('&')[0] || 'Business');

  const focusArea = brief.locationFocus?.trim() || locality;
  const locationPhrase = focusArea.toLowerCase().includes(city.toLowerCase())
    ? focusArea
    : `${focusArea}, ${city}`;

  return {
    strategy: {
      summary: `[Demo Mode Plan] Focused ${brief.durationDays}-day ${brief.objective.toLowerCase()} sprint for ${name} across ${locationPhrase}. Designed around a hyper-local Click-to-WhatsApp and Meta Instant Form funnel highlighting "${offer}" with ${brief.languageStyle} messaging.`,
      positioningAngle: `Position ${name} as the trusted neighborhood specialist in ${locality}, ${city}—emphasizing transparent pricing, verified local results, and personal guidance rather than generic discounts.`,
      funnelPlan: `Stage 1 (Days 1-3): Geo-fenced awareness and problem-solution reels within 6-8 km of ${locality}. Stage 2 (Days 4-5): Direct Lead Form & Click-to-WhatsApp ads featuring "${offer}". Stage 3 (Days 6-7): Retarget video viewers and Instagram engagers with social proof and last-call reminder.`,
      budgetSplit: `Estimated ₹${brief.budgetInr.toLocaleString('en-IN')} over ${brief.durationDays} days (~₹${dailyBudget.toLocaleString('en-IN')}/day): ${prospectingPct}% cold local prospecting (₹${Math.round((brief.budgetInr * prospectingPct) / 100).toLocaleString('en-IN')}) and ${retargetingPct}% warm retargeting & reminder ads (₹${Math.round((brief.budgetInr * retargetingPct) / 100).toLocaleString('en-IN')}).`,
      kpiTargets: `Planning benchmarks only (not guaranteed): target 1.5%+ link CTR on local feed ads, 15-minute WhatsApp follow-up SLA for every incoming lead, and daily lead quality review by ${name} staff.`,
    },
    audienceAnalysis: {
      primaryPersona: `${business.targetAudience || `Local residents and families in ${city}`} actively comparing trustworthy ${business.category.toLowerCase()} options near ${locality}.`,
      demographics: `Primary radius: ${brief.locationFocus || `${locality} + 8 km radius in ${city}, ${business.state}`}. Ages 22-48 (decision-makers & family influencers). Mobile-first Android & WhatsApp users browsing between 7:30-9:30 AM and 7:30-10:30 PM IST.`,
      painPoints: [
        `Uncertainty about quality and hidden fees when choosing a local ${business.category.toLowerCase()} provider`,
        `Limited time to visit multiple places across ${city} traffic without clear upfront details`,
        `Preference for clear guidance in ${brief.languageStyle} before committing`,
        `Looking for genuine local proof and responsive WhatsApp support`,
      ],
      metaTargetingInterests: [
        `${city} Local Residents (Living in or recently in location)`,
        business.category,
        'Small Business & Local Services India',
        'WhatsApp Active Engagers',
        `${business.state} Community & Lifestyle`,
        'Value-Conscious Family Buyers',
      ],
      localHooks: [
        `Reference familiar landmarks near ${locality}, ${city} in the first 3 seconds`,
        `Highlight "${offer}" clearly in both headline and visual banner`,
        `Offer a quick 2-minute WhatsApp enquiry instead of a long website form`,
      ],
    },
    facebookAds: [
      {
        variantName: 'Variant A — Direct Offer & Local Trust',
        primaryText: `Looking for dependable ${business.category.toLowerCase()} right here in ${locality}, ${city}?\n\nAt ${name}, we help ${business.targetAudience.toLowerCase()} with ${business.primaryOffer.toLowerCase()}—backed by transparent guidance and personal attention.\n\nCurrent Highlight: ${offer}\n\nTap below to message our team directly on WhatsApp and book your slot. ${contactLine}.`,
        headline: `${offer.slice(0, 48)} | ${name}`,
        description: `Serving ${locality}, ${city}. Quick response on WhatsApp.`,
        cta: 'Send WhatsApp Message',
        creativeBrief: `Bright, authentic vertical photo or 15-second reel inside ${name} at ${locality} with bold Devanagari/English headline strip showing "${offer}" and a clear location pin for ${city}.`,
      },
      {
        variantName: 'Variant B — Problem-Solution Story',
        primaryText: `Still comparing options across ${city} and unsure who to trust?\n\nMany families in ${locality} tell us they just want honest advice and consistent results. That is why ${name} keeps every step clear from day one.\n\nClaim this campaign offer: ${offer}\n\nClick "Get Quote" to receive full details, timings, and availability directly on your phone.`,
        headline: `Trusted ${business.category} in ${city}`,
        description: `Personal attention near ${locality}. Book a quick visit today.`,
        cta: 'Get Quote',
        creativeBrief: `3-slide Meta Carousel: Slide 1 = Common local problem; Slide 2 = How ${name} solves it step-by-step; Slide 3 = "${offer}" + location map pin in ${locality}, ${city}.`,
      },
      {
        variantName: 'Variant C — Warm Retargeting Reminder',
        primaryText: `Still thinking about visiting ${name} in ${locality}?\n\nSlots for "${offer}" are filling fast this week. Drop a quick "HI" on WhatsApp and our ${city} desk will share timings, directions, and answers in under 10 minutes.\n\n${contactLine}.`,
        headline: `Reserve Your Slot at ${name}`,
        description: `Limited-period offer for ${city} residents.`,
        cta: 'Book Now',
        creativeBrief: `Founder or team 20-second talking-head reel filmed in natural daylight explaining the offer warmly in ${brief.languageStyle}, with large readable subtitles.`,
      },
    ],
    socialCaptions: [
      {
        platform: 'Instagram Feed / Reel',
        tone: business.brandTone,
        caption: `Right in the heart of ${locality}, ${city} — ${name} is making ${business.primaryOffer.toLowerCase()} simpler and more transparent.\n\nThis week's highlight: ${offer}.\n\nSave this post or DM us "INFO" and we will send complete details directly on WhatsApp.`,
        firstComment: `Visit us near ${locality}, ${city} or tap the link in bio for quick WhatsApp directions.`,
      },
      {
        platform: 'Facebook Local Page',
        tone: 'Community & Informative',
        caption: `Namaskar ${city}! We are excited to announce our ${brief.title} at ${name} (${locality}).\n\nWhether you are exploring options for the first time or looking for reliable local guidance, our team is happy to help.\n\nSpecial highlight: ${offer}\n${contactLine} to reserve your visit.`,
        firstComment: `Comment "${city.toUpperCase()}" below and our desk will share full timings and location pin.`,
      },
      {
        platform: 'WhatsApp Broadcast / Status',
        tone: 'Personal & Direct',
        caption: `Hello from ${name}, ${locality}! Quick update: ${offer} is open for the next ${brief.durationDays} days. Reply "DETAILS" here to receive our brochure, fee/pricing sheet, and available slots.`,
        firstComment: `Best posted between 9:00 AM and 10:00 AM IST on WhatsApp Status with a clean location graphic.`,
      },
    ],
    hashtags: [
      `#${cityTag}`,
      `#${cityTag}Local`,
      `#${bizTag}`,
      `#${catTag}${cityTag}`,
      `#${slugTag(business.state) || 'Maharashtra'}Business`,
      `#${slugTag(locality).slice(0, 20) || cityTag}Updates`,
      `#IndianSmallBusiness`,
      `#LocalTrust${cityTag}`,
      `#VocalForLocalIndia`,
      `#${catTag}India`,
      `#${cityTag}Community`,
      `#${cityTag}Deals`,
    ],
    contentCalendar: [
      {
        day: 'Day 1 (Monday)',
        theme: 'Campaign Kickoff & Main Offer Reveal',
        format: 'Instagram Reel + Facebook Video (20 sec)',
        bestTimeIst: '7:30 PM IST',
        hook: `Attention ${locality}, ${city}: Here is how ${name} is simplifying ${business.primaryOffer.toLowerCase()}.`,
        captionIdea: `Introduce the ${brief.title}, highlight "${offer}", and invite viewers to comment or WhatsApp for details.`,
        cta: 'DM "INFO" or tap Send WhatsApp Message',
      },
      {
        day: 'Day 2 (Tuesday)',
        theme: 'Behind-the-Scenes & Local Credibility',
        format: 'Photo Carousel (4 slides)',
        bestTimeIst: '1:00 PM IST',
        hook: `Take a 30-second walk inside ${name} at ${locality}.`,
        captionIdea: `Show your real workspace, team, and daily process so local families recognize the environment before visiting.`,
        cta: 'Save this post for your weekend visit',
      },
      {
        day: 'Day 3 (Wednesday)',
        theme: 'FAQ & Myth-Busting Post',
        format: 'Single Clean Graphic + WhatsApp Status',
        bestTimeIst: '8:00 PM IST',
        hook: `3 questions every ${city} customer asks before choosing ${business.category.toLowerCase()}.`,
        captionIdea: `Answer timing, pricing transparency, and process questions plainly in ${brief.languageStyle}.`,
        cta: 'Message us your question on WhatsApp',
      },
      {
        day: 'Day 4 (Thursday)',
        theme: 'Local Customer / Parent Proof',
        format: 'Testimonial Card + Story Poll',
        bestTimeIst: '7:00 PM IST',
        hook: `Why residents around ${locality} recommend ${name} to their neighbors.`,
        captionIdea: `Share a real, verified customer quote (replace placeholder with your own client permission) plus a quick interactive poll.`,
        cta: 'Vote in our story poll or book a quick call',
      },
      {
        day: 'Day 5 (Friday)',
        theme: 'Weekend Visit Invitation',
        format: 'Short Map/Landmark Reel (15 sec)',
        bestTimeIst: '6:30 PM IST',
        hook: `Planning to visit ${locality} this weekend? Drop by ${name} in 2 minutes.`,
        captionIdea: `Give simple landmark directions in ${city}, opening hours, and a reminder of "${offer}".`,
        cta: 'Tap Get Directions / Book Weekend Slot',
      },
      {
        day: 'Day 6 (Saturday)',
        theme: 'Interactive Q&A & Live Offer Spotlight',
        format: 'Instagram Stories + Facebook Post',
        bestTimeIst: '11:00 AM IST',
        hook: `Weekend desk is open at ${name}, ${city}—ask us anything!`,
        captionIdea: `Walk through the exact benefits of "${offer}" and share quick snapshots from Saturday activity.`,
        cta: 'Send WhatsApp Message to hold a slot',
      },
      {
        day: 'Day 7 (Sunday)',
        theme: 'Final Reminder & Next-Week Prep',
        format: 'Founder Voice-to-Camera Reel + Broadcast',
        bestTimeIst: '5:30 PM IST',
        hook: `Last chance this week to claim ${offer} at ${name}.`,
        captionIdea: `Warm Sunday wrap-up thanking ${city} visitors and reminding undecided leads to book for Monday morning.`,
        cta: 'Tap Book Now before Sunday 9 PM',
      },
    ],
  };
}
