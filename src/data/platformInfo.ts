export interface PlatformInfoTopic {
  slug: string;
  title: string;
  group: 'Utility' | 'Company' | 'Policies & Features' | 'More from Rauth';
  subtitle: string;
  lastUpdated: string;
  isLegalTemplate?: boolean;
  highlights: Array<{ label: string; value: string }>;
  sections: Array<{
    heading: string;
    body: string[];
    bullets?: string[];
  }>;
}

export const PLATFORM_INFO_TOPICS: Record<string, PlatformInfoTopic> = {
  'report-history': {
    slug: 'report-history',
    title: 'Report history',
    group: 'Utility',
    subtitle:
      'Review reports you have submitted across Rauth videos, live streams, Klips, posts, comments, and channels, or file a new safety report.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Review SLA', value: 'Under 24 hours' },
      { label: 'Safety Desk', value: '24/7 Live & VOD' },
      { label: 'Confidentiality', value: 'Reporter Identity Protected' }
    ],
    sections: [
      {
        heading: 'How reporting works on Rauth',
        body: [
          'When you report a video, Klip, post, live broadcast, comment, or channel for violating Rauth Community Guidelines, our Trust & Safety team reviews the content alongside timestamps and account history.',
          'Your identity is kept strictly confidential from the reported creator. Reports submitted while signed in are stored in your account safety log below with current moderation status.'
        ],
        bullets: [
          'Live Stream & Battle Reports: Prioritized during active broadcasts for immediate moderator intervention.',
          'Copyright & DMCA Claims: Processed separately via the statutory 17 U.S.C. § 512 DMCA workflow.',
          'Blocking & Muting: You can immediately block or mute any user so they cannot message you, comment on your content, or appear in your feeds.'
        ]
      }
    ]
  },

  terms: {
    slug: 'terms',
    title: 'Terms of Service',
    group: 'Policies & Features',
    isLegalTemplate: true,
    subtitle:
      'These Terms of Service govern access to and use of Rauth video hosting, Klips, Explore posts, live broadcasts, creator battles, and monetization features.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Template Status', value: 'Counsel Review Required' },
      { label: 'Minimum Age', value: '13+ (18+ Monetization)' },
      { label: 'Content Ownership', value: 'Retained by Creator' }
    ],
    sections: [
      {
        heading: '1. Eligibility & Account Responsibilities',
        body: [
          '[LEGAL TEMPLATE — HAVE QUALIFIED COUNSEL REVIEW BEFORE COMMERCIAL LAUNCH.] By creating an account or accessing Rauth, you confirm that you are at least 13 years of age (or older if required by applicable law in your jurisdiction). Users under 18 may not purchase Hype Points, receive creator payouts, or view Mature (18+) flagged content.',
          'You are responsible for safeguarding your login credentials, maintaining an accurate date of birth, and all activity occurring under your account. Sharing accounts to evade suspensions or bans is strictly prohibited.'
        ]
      },
      {
        heading: '2. Your Content & License Grant to Rauth',
        body: [
          'You retain full ownership of all videos, Klips, live streams, images, comments, and articles you publish on Rauth. To operate the service, you grant Rauth a non-exclusive, worldwide, royalty-free, sublicensable license solely to host, store, transcode, stream, cache, display, and distribute your content in connection with the platform and its discovery feeds.',
          'This license terminates within a commercially reasonable period after you delete content or permanently delete your account, except for copies retained to comply with legal holds, audit logs, or resolved DMCA/safety records.'
        ]
      },
      {
        heading: '3. Prohibited Conduct & Platform Integrity',
        body: [
          'You agree not to violate the Community Guidelines or engage in conduct that harms users, creators, or platform infrastructure.'
        ],
        bullets: [
          'No unlawful, harassing, hateful, violent, non-consensual, or child-exploitative material.',
          'No automated scraping, credential stuffing, rate-limit evasion, or artificial inflation of views, likes, gifts, or battle scores.',
          'No uploading third-party copyrighted audio, video, or artwork without license or valid legal exception.',
          'No unauthorized commercial spam, phishing, malware distribution, or impersonation.'
        ]
      },
      {
        heading: '4. Virtual Items, Subscriptions & Monetization',
        body: [
          'Hype Points, live gifts, Super Thanks tips, and channel memberships are governed by our Refund & Payments Policy and Creator Monetization Terms. Rauth may modify virtual item pricing, supported payment methods, or creator eligibility thresholds upon notice.'
        ]
      },
      {
        heading: '5. Enforcement, Disclaimers & Governing Law',
        body: [
          'Rauth reserves the right to remove content, restrict visibility, withhold disputed balances, or suspend/ban accounts that violate these Terms or create legal or safety risk. The service is provided "AS IS" without warranties to the fullest extent permitted by law. Replace this clause with your entity name, registered corporate address, binding arbitration/venue clause, and statutory consumer exceptions prior to launch.'
        ]
      }
    ]
  },

  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy',
    group: 'Policies & Features',
    isLegalTemplate: true,
    subtitle:
      'How Rauth collects, uses, protects, and lets you export or permanently delete your personal information across web streaming, live broadcasts, and direct messages.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Template Status', value: 'Counsel Review Required' },
      { label: 'Data Sales', value: 'Never Sold to Brokers' },
      { label: 'User Rights', value: 'Self-Serve Export & Delete' }
    ],
    sections: [
      {
        heading: '1. Information We Collect',
        body: [
          '[LEGAL TEMPLATE — HAVE QUALIFIED COUNSEL REVIEW FOR GDPR, UK GDPR, CCPA/CPRA, AND COPPA COMPLIANCE.] We collect only data necessary to operate Rauth safely and reliably:'
        ],
        bullets: [
          'Account & Identity Data: Email address, public handle, display name, bio, avatar, and authentication session tokens.',
          'Private Age-Gate Data: Date of birth stored privately in restricted-access records (never shown publicly) to enforce the 13+ minimum age requirement and Mature (18+) safeguards.',
          'User Content & Communications: Videos, Klips, thumbnails, Explore photos, articles, comments, live streams, and private Direct Messages.',
          'Safety & Moderation Records: Block/mute lists, submitted safety reports, DMCA notices, support tickets, and administrative audit logs.',
          'Payments & Creator Payouts: Billing metadata and Stripe Connect onboarding status processed via Stripe (Rauth does not store raw payment card numbers).'
        ]
      },
      {
        heading: '2. How We Use Information',
        body: [
          'We process data to authenticate accounts, deliver video and real-time GetStream broadcasts, enforce blocklists and rate limits, investigate abuse or DMCA notices, process Hype Points and creator payouts, and improve playback reliability. We do not sell personal viewing histories to third-party ad brokers.'
        ]
      },
      {
        heading: '3. Sharing With Service Providers',
        body: [
          'Rauth relies on vetted infrastructure processors—including Supabase (database & authentication), Stripe (payments & creator KYC/payouts), and GetStream (live video & chat)—solely under data-processing obligations to run the platform, or when compelled by valid legal process or emergency safety obligations (including mandatory NCMEC reporting).'
        ]
      },
      {
        heading: '4. Your Privacy Controls, Export & Deletion',
        body: [
          'You may update your cookie preferences, toggle your Mature (18+) feed filter (for verified adults 18+), manage blocked and muted accounts, export a complete machine-readable JSON or plain-text archive of your account data, deactivate your profile, or permanently delete your account at any time from Settings.'
        ]
      }
    ]
  },

  'community-guidelines': {
    slug: 'community-guidelines',
    title: 'Community Guidelines',
    group: 'Policies & Features',
    isLegalTemplate: true,
    subtitle:
      'Standards of conduct protecting viewers, creators, minors, and live communities across Rauth videos, Klips, Explore posts, live streams, and battles.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Minor Safety', value: 'Zero-Tolerance CSAM / Harm' },
      { label: 'Mature (18+)', value: 'Mandatory Content Labeling' },
      { label: 'Enforcement', value: 'Warn · Remove · Suspend · Ban' }
    ],
    sections: [
      {
        heading: '1. Zero Tolerance for Severe Harm',
        body: [
          '[LEGAL TEMPLATE — REVIEW WITH TRUST & SAFETY COUNSEL.] The following violations result in immediate content removal, permanent account termination, and—where required by law—reporting to law enforcement or NCMEC:'
        ],
        bullets: [
          'Child Sexual Abuse Material (CSAM), child sexual exploitation, grooming, or endangerment of minors.',
          'Credible threats of violence, terrorism, mass-harm incitement, or graphic real-world gore.',
          'Encouragement, instruction, or glorification of suicide or self-harm.',
          'Non-consensual intimate imagery ("revenge porn") or extortion.'
        ]
      },
      {
        heading: '2. Harassment, Hate Speech & Privacy',
        body: [
          'Vigorous debate and creative critique are welcome, but targeted harassment, slurs, dehumanizing attacks against protected groups, doxxing (sharing private addresses, phone numbers, or financial IDs), and coordinated brigading are prohibited.'
        ]
      },
      {
        heading: '3. Mature (18+) Content Labeling',
        body: [
          'Adult-oriented themes (non-explicit artistic nudity, intense horror/combat gaming, strong profanity, or age-restricted discussions) must be flagged as Mature (18+) during upload or before starting a live broadcast. Accounts under 18 are strictly locked out of Mature content, and adult viewers can toggle the Mature Content Filter in Settings.'
        ]
      },
      {
        heading: '4. Spam, Scams & Battle Integrity',
        body: [
          'Mass-commenting phishing links, impersonating creators or Rauth staff, exploiting rate limits, or using automated bots to manipulate live battle scores or engagement metrics will result in removal and account sanctions.'
        ]
      },
      {
        heading: '5. Enforcement Ladder & Appeals',
        body: [
          'Moderators review flagged content against context and severity, issuing dismissals, warnings, content removals, temporary suspensions (e.g., 7 days), or permanent bans. All moderation decisions are logged in an immutable audit trail. Creators may contact Trust & Safety via Contact & Support to appeal contested actions.'
        ]
      }
    ]
  },

  'policy-and-safety': {
    slug: 'policy-and-safety',
    title: 'Policy & Safety',
    group: 'Policies & Features',
    isLegalTemplate: true,
    subtitle:
      'Rauth Community Guidelines, minor protection safeguards, Mature (18+) content filtering, rate limiting, and moderation enforcement.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Minor Safety', value: '13+ Gate & <18 Filters' },
      { label: 'User Controls', value: 'Block, Mute & Report' },
      { label: 'Live Moderation', value: 'Slow Mode & Banned Words' }
    ],
    sections: [
      {
        heading: 'Core Safety Architecture',
        body: [
          'Rauth pairs proactive technical protections—minimum 13+ signup age gating, server-enforced posting/commenting/DM rate limits, and bidirectional user blocking—with a dedicated Moderation Console for reviewing reports and DMCA claims.',
          'Read our complete Community Guidelines page for full conduct rules, mature content labeling obligations, and enforcement procedures.'
        ],
        bullets: [
          'Block Enforcement: Blocked accounts cannot follow you, view your channel, comment on your uploads, or send you direct messages.',
          'Mature Content Protection: 18+ flagged videos, Klips, posts, and live streams are hidden by default and permanently locked for minors under 18.',
          'Report Coverage: Every video, Klip, Explore post, comment, profile, and live stream includes direct safety reporting.'
        ]
      }
    ]
  },

  cookies: {
    slug: 'cookies',
    title: 'Cookie Notice',
    group: 'Policies & Features',
    isLegalTemplate: true,
    subtitle:
      'Transparent breakdown of strictly necessary cookies, optional analytics, and personalization storage used by Rauth—plus one-click consent management.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Template Status', value: 'Counsel Review Required' },
      { label: 'Essential Storage', value: 'Auth · CSRF · Age Gate' },
      { label: 'Consent Control', value: 'Customizable Anytime' }
    ],
    sections: [
      {
        heading: '1. Strictly Necessary Cookies & Local Storage',
        body: [
          '[LEGAL TEMPLATE — REVIEW FOR ePRIVACY / GDPR COMPLIANCE.] Strictly necessary storage is always active because the platform cannot function securely without it. It includes authentication session tokens, CSRF verification states, age-gate enforcement flags, and Stripe payment checkout states.'
        ]
      },
      {
        heading: '2. Analytics & Playback Diagnostics (Optional)',
        body: [
          'When enabled, diagnostics help measure stream latency, video buffering failures, and page errors so our engineering team can maintain smooth playback.'
        ]
      },
      {
        heading: '3. Feed Personalization & Preferences (Optional)',
        body: [
          'Stores UI theme choices, sidebar state, category filters, and Mature (18+) display preferences across browser visits.'
        ]
      }
    ]
  },

  refunds: {
    slug: 'refunds',
    title: 'Refund & Payments Policy',
    group: 'Policies & Features',
    isLegalTemplate: true,
    subtitle:
      'Billing rules, Hype Points virtual currency purchases, channel subscription cancellations, unauthorized transaction handling, and chargebacks.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Template Status', value: 'Counsel Review Required' },
      { label: 'Processor', value: 'Stripe Checkout' },
      { label: 'Digital Goods', value: 'Final Once Redeemed' }
    ],
    sections: [
      {
        heading: '1. Hype Points & Virtual Gifts',
        body: [
          '[LEGAL TEMPLATE — HAVE QUALIFIED COUNSEL REVIEW FOR DIGITAL GOODS & CONSUMER PROTECTION LAWS.] Purchases of Hype Points packs are processed via Stripe Checkout and credited immediately to your Rauth balance. Because Hype Points are digital consumables, purchases are generally final and non-refundable once delivered or spent on live gifts, pinned Super Chats, or Super Thanks tips, except where required by mandatory local consumer law (such as EU/UK statutory cooling-off rights before consumption begins).'
        ]
      },
      {
        heading: '2. Channel Subscriptions & Recurring Billing',
        body: [
          'Creator channel memberships renew automatically at the monthly rate disclosed at checkout until canceled. You may cancel anytime via your billing settings before the renewal date; access continues through the end of the already-paid billing period with no partial-month refunds unless required by law.'
        ]
      },
      {
        heading: '3. Unauthorized Charges, Errors & Chargebacks',
        body: [
          'If you notice a duplicate charge, technical failure where Hype Points were not delivered, or unauthorized billing, contact Creator Support within 14 days so we can investigate and issue an appropriate reversal. Fraudulent chargebacks after consuming virtual gifts or tips may result in balance deduction and account suspension.'
        ]
      }
    ]
  },

  'creator-monetization-terms': {
    slug: 'creator-monetization-terms',
    title: 'Creator Monetization Terms',
    group: 'Policies & Features',
    isLegalTemplate: true,
    subtitle:
      'Eligibility, 70% revenue split mechanics, Stripe Connect KYC & tax compliance, payout thresholds, and sponsorship disclosure rules for monetized creators.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Template Status', value: 'Counsel Review Required' },
      { label: 'Creator Split', value: '70% Net Eligible Revenue' },
      { label: 'KYC & Tax', value: 'Stripe Connect Express' }
    ],
    sections: [
      {
        heading: '1. Eligibility & Account Standing',
        body: [
          '[LEGAL TEMPLATE — HAVE TAX & PAYMENTS COUNSEL REVIEW BEFORE LAUNCH.] To enable monetization, receive live battle gifts, tips, or channel subscriptions, or withdraw payable balances, you must: (a) be at least 18 years old (or age of legal majority), (b) maintain an active account in good standing without unresolved Community Guidelines strikes or repeat copyright violations, and (c) complete Stripe Connect Express identity onboarding.'
        ]
      },
      {
        heading: '2. Revenue Share & Settlement',
        body: [
          'Subject to payment processing fees, applicable transaction taxes, and chargeback/refund reserves, monetized creators receive 70% of net revenue from eligible fan gifts, Super Thanks tips, pinned chats, and channel membership subscriptions. Balances are tracked server-side in cents and paid out to your verified bank account via Stripe Connect once minimum payout thresholds are met.'
        ]
      },
      {
        heading: '3. KYC Verification, Tax Forms & Withholding',
        body: [
          'Payouts cannot be released until Stripe Connect identity verification (KYC) and required tax documentation (such as IRS Form W-9 for U.S. creators or W-8BEN/W-8BEN-E for non-U.S. creators) are completed. Rauth or its payment partner may issue annual tax statements (e.g., Form 1099-NEC / 1099-K) and withhold statutory taxes where required.'
        ]
      },
      {
        heading: '4. Sponsored Content & Disclosure',
        body: [
          'Creators running paid brand deals or sponsored integrations must enable Rauth Paid Promotion disclosures and comply with FTC endorsement guidelines and local advertising laws.'
        ]
      }
    ]
  },

  copyright: {
    slug: 'copyright',
    title: 'Copyright & DMCA Policy',
    group: 'Company',
    isLegalTemplate: true,
    subtitle:
      'Intellectual property protections, formal 17 U.S.C. § 512 DMCA takedown notice submission, creator counter-notifications, and repeat infringer policy.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Statute', value: '17 U.S.C. § 512 (DMCA)' },
      { label: 'Designated Agent', value: 'copyright@rauth.tv' },
      { label: 'Enforcement', value: 'Repeat Infringer Termination' }
    ],
    sections: [
      {
        heading: '1. Respecting Intellectual Property',
        body: [
          '[LEGAL TEMPLATE — REGISTER A DESIGNATED DMCA AGENT WITH THE U.S. COPYRIGHT OFFICE BEFORE LAUNCH.] Creators may only upload videos, music, thumbnails, photos, and articles they created or hold valid licenses/fair-use rights to distribute.'
        ]
      },
      {
        heading: '2. Filing a Formal DMCA Takedown Notice',
        body: [
          'Copyright owners (or authorized agents) may submit a statutory takedown request using the interactive form below. Under 17 U.S.C. § 512(f), anyone who knowingly materially misrepresents that material is infringing may be liable for damages.'
        ],
        bullets: [
          'Identify the copyrighted work claimed to have been infringed.',
          'Provide the exact Rauth URL or Content ID locating the allegedly infringing material.',
          'Include full legal contact details, good-faith belief statement, accuracy statement under penalty of perjury, and electronic signature.'
        ]
      },
      {
        heading: '3. Counter-Notification & Repeat Infringers',
        body: [
          'If your upload was removed due to mistake or misidentification, you may submit a DMCA Counter-Notice below referencing the DMCA Notice ID. Consistent with 17 U.S.C. § 512(i), Rauth maintains a policy of terminating accounts of repeat copyright infringers in appropriate circumstances.'
        ]
      }
    ]
  },

  dmca: {
    slug: 'dmca',
    title: 'DMCA Takedown & Counter-Notice',
    group: 'Company',
    isLegalTemplate: true,
    subtitle:
      'Submit a formal copyright takedown notice under 17 U.S.C. § 512(c)(3) or file a creator counter-notification.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Statute', value: '17 U.S.C. § 512(c)(3)' },
      { label: 'Designated Agent', value: 'copyright@rauth.tv' },
      { label: 'Counter-Notice', value: 'Uploader Rights Workflow' }
    ],
    sections: [
      {
        heading: 'Statutory Notice & Counter-Notice Process',
        body: [
          'Complete the takedown notice form below to report unauthorized use of copyrighted works on Rauth, or submit a counter-notice if you own the rights or hold valid fair-use authorization for removed content.'
        ]
      }
    ]
  },

  'contact-us': {
    slug: 'contact-us',
    title: 'Contact & Support',
    group: 'Company',
    subtitle:
      'Reach Rauth Creator Support, Trust & Safety, Privacy & Data Requests, Copyright/DMCA Agent, Press Relations, or Brand Partnerships.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Creator Support', value: 'support@rauth.tv' },
      { label: 'Trust & Safety', value: 'safety@rauth.tv' },
      { label: 'Response Target', value: 'Within 1 Business Day' }
    ],
    sections: [
      {
        heading: 'Support & Escalation Channels',
        body: [
          'Submit a real support ticket using the form below. Signed-in users automatically attach their account ID so our specialists can resolve payout, streaming, moderation appeal, or privacy inquiries quickly.'
        ],
        bullets: [
          'General & Technical Support: Video uploads, GetStream live ingest, and account recovery.',
          'Creator Monetization & Payouts: Hype Points billing, Stripe Connect onboarding, and tax questions.',
          'Trust, Safety & Appeals: Policy strike appeals, urgent safety escalations, and minor protection.',
          'Privacy & Legal: Data access inquiries, law enforcement requests, and DMCA correspondence.'
        ]
      }
    ]
  },

  about: {
    slug: 'about',
    title: 'About Rauth',
    group: 'Company',
    subtitle:
      'Rauth brings long-form video, live streaming, real-time creator battles, Klips, photography, and independent press together in one creator-first platform.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Creator Rev Share', value: '70% Net Split' },
      { label: 'Formats', value: 'Video · Live · Klips · Articles' },
      { label: 'Safety', value: 'Human + Automated Moderation' }
    ],
    sections: [
      {
        heading: 'Our mission',
        body: [
          'Rauth was built around a simple premise: creators and independent journalists should not have to fracture their communities across five disconnected apps just to publish a documentary, host a live stream, drop a short klip, and write a companion dispatch.',
          'By unifying high-bitrate streaming, dual-creator PK arenas, community photography, and long-form editorial articles under transparent monetization rules, Rauth gives independent voices sustainable ownership over their audience.'
        ]
      }
    ]
  },

  press: {
    slug: 'press',
    title: 'Press',
    group: 'Company',
    subtitle:
      'Official announcements, newsroom resources, executive bios, and brand guidelines for journalists covering Rauth.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Press Desk', value: 'press@rauth.tv' },
      { label: 'Media Kit', value: 'Logos & Product Stills' },
      { label: 'Briefings', value: 'Quarterly Creator Reports' }
    ],
    sections: [
      {
        heading: 'Newsroom inquiries & media resources',
        body: [
          'Reporters, editors, and broadcast producers can request executive interviews, platform growth statistics, and high-resolution product screenshots through our press desk.'
        ]
      }
    ]
  },

  creators: {
    slug: 'creators',
    title: 'Creators',
    group: 'Company',
    subtitle:
      'Resources, monetization pathways, production tools, and growth programs designed to help Rauth creators build lasting careers.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Revenue Share', value: '70% Creator Cut' },
      { label: 'Formats', value: 'VOD · Live · Klips · Battles' },
      { label: 'Payouts', value: 'Stripe Connect Express' }
    ],
    sections: [
      {
        heading: 'Built for multi-format creators',
        body: [
          'Rauth Creator Studio brings video publishing, live broadcast controls, community posts, and live battle matchmaking into one streamlined workspace—governed by transparent Creator Monetization Terms.'
        ]
      }
    ]
  },

  advertise: {
    slug: 'advertise',
    title: 'Advertise',
    group: 'Company',
    subtitle:
      'Connect your brand with high-intent video audiences, live esports & creator battles, and independent editorial sponsorships on Rauth.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Brand Safety', value: 'Verified Channels' },
      { label: 'Formats', value: 'In-Stream · Sponsorships' },
      { label: 'Disclosure', value: 'Built-In Paid Labels' }
    ],
    sections: [
      {
        heading: 'Direct creator sponsorships & native campaigns',
        body: [
          'Rauth connects advertisers with creators through transparent sponsorship disclosures and Media Kits.'
        ]
      }
    ]
  },

  developers: {
    slug: 'developers',
    title: 'Developers',
    group: 'Company',
    subtitle:
      'Documentation, embed specifications, stream ingest protocols, and webhook APIs for building on top of Rauth.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Ingest', value: 'WebRTC / GetStream' },
      { label: 'APIs', value: 'REST & Real-Time Events' },
      { label: 'Security', value: 'JWT & Row-Level Rules' }
    ],
    sections: [
      {
        heading: 'Platform APIs & streaming integrations',
        body: [
          'Rauth uses low-latency WebRTC broadcasts, server-authoritative scoring, and Supabase Realtime channels for live community interactions.'
        ]
      }
    ]
  },

  'how-rauth-works': {
    slug: 'how-rauth-works',
    title: 'How Rauth works',
    group: 'Policies & Features',
    subtitle:
      'An inside look at Rauth discovery feeds, live battle scoring, Trust & Safety review, and creator monetization mechanics.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Discovery', value: 'Categories & Subscriptions' },
      { label: 'Live Battles', value: 'Server-Verified Scoring' },
      { label: 'Safety', value: 'Rate Limits & Moderation' }
    ],
    sections: [
      {
        heading: 'Discovery, streaming & safety together',
        body: [
          'Rauth surfaces content based on explicit categories, subscriptions, and community engagement, while protecting viewers through age gates, Mature (18+) filters, and user-controlled blocking.'
        ]
      }
    ]
  },

  'test-new-features': {
    slug: 'test-new-features',
    title: 'Test new features',
    group: 'Policies & Features',
    subtitle:
      'Opt into early experimental features from Rauth Labs and help shape upcoming streaming, battle, and creator tools.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Program', value: 'Rauth Labs Beta' },
      { label: 'Availability', value: 'Free Opt-In' },
      { label: 'Control', value: 'Toggle Anytime' }
    ],
    sections: [
      {
        heading: 'Active Rauth Labs experiments',
        body: [
          'Toggle any experimental capability below to preview upcoming Rauth tools in your browser session.'
        ]
      }
    ]
  },

  'nfl-sunday-ticket': {
    slug: 'nfl-sunday-ticket',
    title: 'Sports & Multi-View',
    group: 'Policies & Features',
    subtitle:
      'Build custom multi-view live sports rooms and join creator watch-alongs on Rauth.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Multi-View', value: 'Up to 4 Live Feeds' },
      { label: 'Chat', value: 'Moderated Live Rooms' },
      { label: 'Resolution', value: '1080p60 Low-Latency' }
    ],
    sections: [
      {
        heading: 'Synchronized multi-view watch rooms',
        body: [
          'Combine live broadcasts in split-screen rooms with moderated chat and creator commentary.'
        ]
      }
    ]
  },

  'rauth-premium': {
    slug: 'rauth-premium',
    title: 'Rauth Premium',
    group: 'More from Rauth',
    subtitle:
      'Ad-free viewing across videos and Klips, background playback, and higher creator watch-time payouts.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Playback', value: 'Zero Pre-Roll Ads' },
      { label: 'Quality', value: 'Enhanced Bitrate' },
      { label: 'Payouts', value: '70% Creator Pool' }
    ],
    sections: [
      {
        heading: 'Uninterrupted watching',
        body: [
          'Rauth Premium supports creators directly while unlocking enhanced playback across desktop and mobile web.'
        ]
      }
    ]
  },

  'rauth-tv': {
    slug: 'rauth-tv',
    title: 'Rauth TV',
    group: 'More from Rauth',
    subtitle:
      'Live broadcast channels, newsrooms, sports streams, and multi-view grids built seamlessly into Rauth.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Live Feeds', value: 'Low-Latency WebRTC' },
      { label: 'Safety', value: 'Age & Mature Filters' },
      { label: 'Multi-View', value: 'Up to 4 Streams' }
    ],
    sections: [
      {
        heading: 'Live streaming at broadcast quality',
        body: [
          'Switch effortlessly between live independent channels, esports rooms, and multi-host arenas.'
        ]
      }
    ]
  },

  'rauth-music': {
    slug: 'rauth-music',
    title: 'Rauth Music',
    group: 'More from Rauth',
    subtitle:
      'Live acoustic sessions, creator remixes, DJ streams, and music performances.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Sessions', value: 'Live & Studio' },
      { label: 'Licensing', value: 'Rights-Cleared Catalog' },
      { label: 'Support', value: 'Direct Fan Tips' }
    ],
    sections: [
      {
        heading: 'Built for live musicians and listeners',
        body: [
          'Discover independent artists, live DJ sets, and fan-supported concert streams.'
        ]
      }
    ]
  },

  'rauth-kids': {
    slug: 'rauth-kids',
    title: 'Rauth Kids & Family Safety',
    group: 'More from Rauth',
    subtitle:
      'Family-oriented discovery with strict minor protection rules, zero personalized ad tracking, and mature content locks.',
    lastUpdated: 'December 2026',
    highlights: [
      { label: 'Age Rule', value: '13+ Accounts Only' },
      { label: 'Privacy', value: 'COPPA-Aligned Controls' },
      { label: 'Mature Filter', value: 'Locked Off for <18' }
    ],
    sections: [
      {
        heading: 'Minor protection standards',
        body: [
          'Rauth strictly prohibits accounts for users under 13, locks all Mature (18+) media for accounts under 18, and disables monetization payouts for minors.'
        ]
      }
    ]
  }
};

export const LEGAL_FOOTER_LINKS = [
  { label: 'Terms of Service', slug: 'terms' },
  { label: 'Privacy Policy', slug: 'privacy' },
  { label: 'Community Guidelines', slug: 'community-guidelines' },
  { label: 'Cookie Notice', slug: 'cookies' },
  { label: 'Refund & Payments', slug: 'refunds' },
  { label: 'Creator Terms', slug: 'creator-monetization-terms' },
  { label: 'DMCA / Copyright', slug: 'copyright' },
  { label: 'Contact & Support', slug: 'contact-us' }
];

export const SIDEBAR_FOOTER_GROUP_1 = [
  { label: 'About', slug: 'about' },
  { label: 'Press', slug: 'press' },
  { label: 'DMCA / Copyright', slug: 'copyright' },
  { label: 'Contact & Support', slug: 'contact-us' },
  { label: 'Creators', slug: 'creators' },
  { label: 'Advertise', slug: 'advertise' },
  { label: 'Developers', slug: 'developers' }
];

export const SIDEBAR_FOOTER_GROUP_2 = [
  { label: 'Terms', slug: 'terms' },
  { label: 'Privacy', slug: 'privacy' },
  { label: 'Community Guidelines', slug: 'community-guidelines' },
  { label: 'Cookies', slug: 'cookies' },
  { label: 'Refunds', slug: 'refunds' },
  { label: 'Creator Terms', slug: 'creator-monetization-terms' },
  { label: 'Policy & Safety', slug: 'policy-and-safety' }
];

export const SIDEBAR_MORE_FROM_RAUTH = [
  { label: 'Rauth Premium', slug: 'rauth-premium' },
  { label: 'Rauth TV', slug: 'rauth-tv' },
  { label: 'Rauth Music', slug: 'rauth-music' },
  { label: 'Rauth Kids', slug: 'rauth-kids' },
  { label: 'Rauth Labs', slug: 'test-new-features' }
];
