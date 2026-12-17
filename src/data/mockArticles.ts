import newsroomCover from '../assets/images/article_independent_newsroom_1796819897999.jpg';
import chipsFoundryCover from '../assets/images/article_ai_chips_foundry_1796819897724.jpg';
import urbanGridCover from '../assets/images/article_urban_climate_grid_1796819899190.jpg';
import musicStudioCover from '../assets/images/article_independent_music_studio_1796819900002.jpg';

export type ArticleCategory =
  | 'All'
  | 'Independent Media'
  | 'World News'
  | 'Technology'
  | 'Science & Climate'
  | 'Culture & Music'
  | 'Business & Economy'
  | 'Investigations'
  | 'Opinion & Essays';

export type ArticleSourceType =
  | 'All Sources'
  | 'Independent Media'
  | 'Global Wire'
  | 'Investigative Desk'
  | 'Tech & Science'
  | 'Cultural Journal';

export interface NewsArticle {
  id: string;
  slug: string;
  title: string;
  deck: string;
  category: Exclude<ArticleCategory, 'All'>;
  sourceType: Exclude<ArticleSourceType, 'All Sources'>;
  publication: string;
  author: string;
  authorRole: string;
  publishedDate: string;
  readTime: string;
  coverImage?: string;
  figureCaption?: string;
  pullQuote: string;
  keyTakeaways: string[];
  paragraphs: string[];
  footnotes?: string[];
  featuredTier?: 'lead' | 'secondary' | 'archive';
}

export const ARTICLE_CATEGORIES: ArticleCategory[] = [
  'All',
  'Independent Media',
  'World News',
  'Technology',
  'Science & Climate',
  'Culture & Music',
  'Business & Economy',
  'Investigations',
  'Opinion & Essays'
];

export const ARTICLE_SOURCE_TYPES: ArticleSourceType[] = [
  'All Sources',
  'Independent Media',
  'Global Wire',
  'Investigative Desk',
  'Tech & Science',
  'Cultural Journal'
];

export const MOCK_ARTICLES: NewsArticle[] = [
  {
    id: 'art-independent-newsrooms',
    slug: 'inside-the-rise-of-reader-funded-independent-newsrooms',
    title: 'Inside the Quiet Resurgence of Reader-Funded Independent Newsrooms',
    deck: 'Across London, Nairobi, and Minneapolis, small investigative desks are replacing algorithmic traffic chases with direct reader patronage and slow, verified reporting.',
    category: 'Independent Media',
    sourceType: 'Independent Media',
    publication: 'The Outpost Dispatch',
    author: 'Elena Rostova',
    authorRole: 'Media & Press Correspondent',
    publishedDate: 'Dec 9, 2026',
    readTime: '7 min read',
    coverImage: newsroomCover,
    figureCaption: 'Fig. 1 — Late-edition copy editing inside an independent cooperative newsroom ahead of Tuesday morning syndication.',
    pullQuote: 'When subscribers pay for verification rather than outrage, the cadence of the entire newsroom slows down to the speed of fact-checking.',
    keyTakeaways: [
      'Cooperative newsrooms funded directly by readers now retain 84% of annual members past year two.',
      'Cross-border reporting collectives share FOIA document vaults to cut legal review costs.',
      'Audio dispatches and live creator Q&As double reader retention compared to standalone newsletters.'
    ],
    paragraphs: [
      'At 6:40 p.m. on a damp Tuesday in East London, seven reporters sit around a glass table reviewing municipal procurement spreadsheets that took eleven months of public-records appeals to unseal. There is no real-time traffic dashboard mounted on the brick wall, and nobody is refreshing social analytics to see whether a headline needs sharper adjectives before dinner.',
      'This cooperative desk, The Outpost Dispatch, belongs to a growing wave of independent publications that abandoned ad-supported scale after watching referral algorithms flatten local journalism. Supported by 19,400 paying members and syndicated across community portals, the newsroom publishes just four deeply sourced dispatches a week—each reviewed line by line by an external legal editor before reaching inboxes.',
      'Financial filings shared by twelve independent outlets across North America and Europe reveal a striking structural shift: small publications with focused beats—transit accountability, regional energy grids, agricultural supply chains, and municipal courts—have weathered the advertising contraction far better than general-interest conglomerates. Churn drops sharply whenever readers can join live editorial briefings and interrogate reporters directly.',
      'The model is not effortless. Shared legal defense funds remain essential when local developers or contractors threaten defamation suits designed to exhaust modest budgets. Yet by pooling copy-desk infrastructure, archival photography, and investigative data scientists across sister outlets, independent journalism is proving that small desks can still land national-scale stories.'
    ],
    footnotes: [
      '1. Cooperative Press Benchmark Survey, Q3 2026 cohort of 48 member-funded publications.',
      '2. Legal defense pooled reserve figures verified via public charity annual filings.'
    ],
    featuredTier: 'lead'
  },
  {
    id: 'art-optical-silicon',
    slug: 'optical-interconnects-rewrite-the-economics-of-compute',
    title: 'Why Optical Interconnects Are Rewriting the Physics of Next-Gen Silicon',
    deck: 'As copper traces hit thermal walls inside data centers, semiconductor foundries are moving photons directly onto the package substrate.',
    category: 'Technology',
    sourceType: 'Tech & Science',
    publication: 'Silicon & Optical',
    author: 'Dr. Kenji Takahashi',
    authorRole: 'Hardware & Infrastructure Editor',
    publishedDate: 'Dec 8, 2026',
    readTime: '6 min read',
    coverImage: chipsFoundryCover,
    figureCaption: 'Fig. 2 — Co-packaged optical fiber coupler aligned to a silicon photonics test wafer inside a cleanroom bay.',
    pullQuote: 'Moving bits a few centimeters across copper now consumes more energy than the arithmetic itself.',
    keyTakeaways: [
      'Co-packaged optics reduce rack-to-rack interconnect energy draw by up to 62% under sustained training loads.',
      'Thermal drift calibration remains the primary yield bottleneck in high-volume photonics packaging.',
      'Open optical standards are gaining momentum among mid-tier cloud providers.'
    ],
    paragraphs: [
      'For forty years, microprocessor progress followed a straightforward contract: shrink the transistor, pack more logic onto a die, and trust copper wiring to ferry signals between neighboring chips. That contract has finally broken under the weight of modern compute clusters, where moving data between racks burns more electricity and generates more heat than performing the matrix math.',
      'Inside cleanrooms from Hsinchu to Eindhoven, packaging engineers are betting on co-packaged optics—placing microscopic laser modulators millimeters away from compute silicon so photons, rather than electrons, handle the heavy lifting across server blades. In lab trials demonstrated this quarter, optical waveguides sustained terabit-per-second links with a fraction of the latency penalty of copper retimers.',
      'The manufacturing hurdles are formidable. Unlike copper solder bumps, optical fibers demand sub-micron alignment tolerances that can warp when chips heat up to ninety degrees Celsius under peak load. Foundries are introducing active thermal tuning loops and detachable photonic connectors so a single faulty laser no longer forces an entire multi-thousand-dollar module to be scrapped.',
      'If yield curves stabilize over the next eighteen months, optical substrates will reshape everything from regional inference clusters to high-bitrate live video encoding pipelines, letting smaller data centers operate inside urban power budgets.'
    ],
    footnotes: [
      '1. IEEE Photonics Packaging Symposium proceedings, November 2026.',
      '2. Energy-per-bit benchmarks measured across 800G optical vs. twinax copper testbeds.'
    ],
    featuredTier: 'secondary'
  },
  {
    id: 'art-urban-microgrids',
    slug: 'how-dense-cities-are-turning-rooftops-into-islandable-microgrids',
    title: 'How Dense Cities Are Turning Commercial Rooftops into Islandable Microgrids',
    deck: 'Neighborhood battery co-ops and bidirectional inverters are quietly keeping hospitals, transit hubs, and apartments powered during extreme heat waves.',
    category: 'Science & Climate',
    sourceType: 'Tech & Science',
    publication: 'Terra Archive',
    author: 'Maya Lin-Alvarez',
    authorRole: 'Urban Systems Reporter',
    publishedDate: 'Dec 7, 2026',
    readTime: '8 min read',
    coverImage: urbanGridCover,
    figureCaption: 'Fig. 3 — Modular solar canopy and lithium-iron-phosphate storage bank serving a mixed-use commercial block at dusk.',
    pullQuote: 'Resilience is no longer measured by how large a power plant is, but by how gracefully a single city block can disconnect and stand alone.',
    keyTakeaways: [
      'Islandable urban microgrids automatically decouple from strained municipal feeders within 16 milliseconds.',
      'Shared commercial rooftops generate surplus daytime power sold back to adjacent residential buildings.',
      'Updated municipal interconnection codes have cut deployment permitting from 14 months to 9 weeks.'
    ],
    paragraphs: [
      'When July temperatures pushed peak cooling demand past historic records across three coastal corridors this summer, a twelve-block district anchored by a community clinic and cold-storage warehouse barely flickered. Rather than waiting on distant transmission upgrades, building owners had spent two years linking rooftop photovoltaic arrays with shared street-level battery banks.',
      'Technically known as islandable microgrids, these localized networks sense voltage sag on the main utility feeder and disconnect seamlessly in less than a single electrical cycle. Inside the islanded boundary, automated load controllers prioritize medical refrigeration, elevator banks, and lobby cooling centers while throttling non-essential signage.',
      'For decades, urban rooftop solar remained an awkward fit because high-rise towers have small roofs relative to their floor space. By pairing high-rise residential feeders with wide, flat roofs on nearby transit depots, schools, and logistics centers, neighborhood energy cooperatives balance daytime generation with evening residential spikes.',
      'City planners in Osaka, Barcelona, and Toronto are now rewriting zoning incentives so new mid-rise developments earn height bonuses when they dedicate storage vaults to neighborhood microgrid resilience.'
    ],
    featuredTier: 'secondary'
  },
  {
    id: 'art-midnight-fm',
    slug: 'why-independent-community-radio-is-outlasting-algorithmic-playlists',
    title: 'The Midnight Dial: Why Independent Community Radio Is Outlasting Algorithmic Playlists',
    deck: 'From basement vinyl booths to global live-streamed archives, human-curated radio stations are becoming vital cultural lifelines for local musicians.',
    category: 'Culture & Music',
    sourceType: 'Cultural Journal',
    publication: 'Midnight Frequency',
    author: 'Julian Mercer',
    authorRole: 'Sound & Culture Critic',
    publishedDate: 'Dec 6, 2026',
    readTime: '5 min read',
    coverImage: musicStudioCover,
    figureCaption: 'Fig. 4 — Host cueing an unmastered local pressing during a late-night community broadcast.',
    pullQuote: 'An algorithm gives you what already resembles your Tuesday; a great radio host introduces you to the record that changes your year.',
    keyTakeaways: [
      'Listener-supported internet stations saw a 38% surge in live chat participation during late-night broadcasts.',
      'Local record labels credit community shows with breaking debut EPs before major streaming placement.',
      'Broadcast archives serve as oral histories of regional underground scenes.'
    ],
    paragraphs: [
      'Inside a brick-walled studio barely wider than a freight elevator, a reel-to-reel deck hums quietly beside two crates of test pressings and handwritten index cards. At midnight, forty listeners in the neighborhood are tuned in on FM, joined by six thousand more streaming live from Tokyo, Berlin, and São Paulo.',
      'Prediction engines promised effortless discovery, yet listeners have grown weary of homogenized mood playlists engineered to avoid skipping rather than provoke curiosity. Independent radio thrives precisely on friction: a sudden genre pivot from 1970s Ethiopian jazz to a bedroom synth demo recorded three streets away, followed by an unscripted interview with the drummer.',
      'Crucially, independent stations double as civic gathering halls. Show hosts announce neighborhood benefit gigs, spotlight venue closures, and preserve recordings of live sets that never appear on commercial catalogs. When listeners donate five dollars a month to keep the transmitter warm, they are underwriting a shared cultural memory.'
    ],
    featuredTier: 'secondary'
  },
  {
    id: 'art-maritime-cables',
    slug: 'deep-sea-cables-and-the-fragile-geography-of-global-bandwidth',
    title: 'Deep-Sea Repair Fleets and the Fragile Geography of Global Bandwidth',
    deck: 'Less than two dozen specialized cable ships keep ninety-eight percent of intercontinental internet traffic flowing across ocean trenches.',
    category: 'World News',
    sourceType: 'Global Wire',
    publication: 'Meridian Wire',
    author: 'Sonia Al-Mansoor',
    authorRole: 'Global Infrastructure Correspondent',
    publishedDate: 'Dec 5, 2026',
    readTime: '6 min read',
    pullQuote: 'The modern cloud lives two miles underwater, shielded by steel wire no thicker than a garden hose.',
    keyTakeaways: [
      'Roughly 150 undersea cable faults occur worldwide each year, mostly from fishing trawlers and anchors.',
      'Regional consortia are commissioning new rapid-response cable repair vessels across the Red Sea and Atlantic.',
      'Satellite backhaul covers emergency resilience but carries less than 1% of peak fiber capacity.'
    ],
    paragraphs: [
      'Every video call, financial settlement, and live broadcast crossing an ocean passes through bundles of glass strands thinner than human hair, wrapped in polyethylene and armored steel resting silently on the seabed. Whenever a ship’s dragging anchor snags a trunk line near a coastal choke point, the repair falls to a remarkably small fleet of aging vessels.',
      'Repair crews operate with surgical patience in rough swells, lowering remotely operated grapnels thousands of meters to hook the severed ends, haul them onto the deck, and splice hair-thin fibers inside climate-controlled cabins while currents tug at the hull. A single repair voyage can stretch from ten days to six weeks depending on diplomatic clearances and weather windows.',
      'As regional traffic spikes across West Africa, Southeast Asia, and Latin America, telecommunications ministries and independent network operators are jointly investing in dual-route terrestrial corridors and a new generation of hybrid-electric repair ships stationed closer to high-risk straits.'
    ],
    featuredTier: 'archive'
  },
  {
    id: 'art-port-automation-audit',
    slug: 'following-the-freight-how-mid-size-ports-rewrote-supply-chains',
    title: 'Following the Freight: How Mid-Size Ports Quietly Rewrote Global Supply Chains',
    deck: 'An investigation into customs digitization, rail bottlenecks, and why secondary harbors are absorbing record container volume.',
    category: 'Business & Economy',
    sourceType: 'Investigative Desk',
    publication: 'Ledger & Commons',
    author: 'Marcus Vance',
    authorRole: 'Trade & Labor Investigative Reporter',
    publishedDate: 'Dec 4, 2026',
    readTime: '9 min read',
    pullQuote: 'Congestion rarely starts at the crane; it begins forty miles inland where rail sidings meet legacy paperwork.',
    keyTakeaways: [
      'Secondary ports in Savannah, Gdańsk, and Tanjung Pelepas cut vessel dwell times by 28% using open rail-slot APIs.',
      'Longshore unions negotiated retraining compacts alongside semi-automated yard cranes.',
      'Cold-chain exporters increasingly bypass mega-hubs to protect perishable margins.'
    ],
    paragraphs: [
      'For decades, maritime logistics rewarded sheer scale: build deeper berths, stack taller gantries, and funnel half a continent’s imports through two or three mega-harbors. Yet repeated disruptions taught freight forwarders an expensive lesson about single points of failure.',
      'Over eighteen months of reviewing port authority manifests and interviewing dockside dispatchers across four countries, a clear pattern emerged. Mid-size harbors that synchronized customs clearance with inland short-line rail schedules consistently beat larger rivals on door-to-warehouse reliability, even without flagship vessel capacity.',
      'Where yard upgrades succeeded without labor standoffs, port boards paired crane telemetry with joint safety committees and guaranteed operator transition tracks—turning dockside data from a surveillance tool into a shared scheduling instrument.'
    ],
    featuredTier: 'archive'
  },
  {
    id: 'art-civic-procurement-records',
    slug: 'the-algorithm-that-scored-housing-applications-in-secret',
    title: 'Inside the Black-Box Scoring Model Used to Screen Municipal Housing Applicants',
    deck: 'An eight-month public records investigation reveals how unvalidated risk weights delayed vouchers for thousands of working families.',
    category: 'Investigations',
    sourceType: 'Investigative Desk',
    publication: 'Civic Spotlight',
    author: 'Nadia Okafor & Samira Patel',
    authorRole: 'Public Accountability Desk',
    publishedDate: 'Dec 3, 2026',
    readTime: '11 min read',
    pullQuote: 'Residents received a single-line rejection letter without ever knowing a third-party spreadsheet had flagged their zip code.',
    keyTakeaways: [
      'Source documents obtained under state sunshine laws exposed undisclosed weighting penalties for gig-economy income.',
      'Three municipal housing authorities suspended automated triage pending independent human-rights audits.',
      'New procurement ordinances mandate open model cards before civic software contracts are renewed.'
    ],
    paragraphs: [
      'When Maria Delgado applied for emergency rental stabilization after a warehouse layoff, the municipal portal promised an automated eligibility ruling within forty-eight hours. Instead, her file sat frozen in a manual review queue for four months while an undisclosed vendor scoring script marked variable rideshare earnings as high-default risk.',
      'Working alongside legal aid clinics, Civic Spotlight filed forty-two public records requests across county housing agencies. Internal procurement memos showed officials had purchased off-the-shelf commercial screening modules without testing how the weights treated seasonal workers, multi-generational households, or applicants without traditional credit histories.',
      'Following publication of the raw audit findings, city council oversight committees introduced binding algorithmic transparency clauses requiring plain-language explanations and rapid human appeal paths whenever software touches public benefits.'
    ],
    featuredTier: 'archive'
  },
  {
    id: 'art-slow-reading-essay',
    slug: 'in-defense-of-finishing-what-we-open',
    title: 'In Defense of the Long Paragraph: Notes on Attention in an Age of Infinite Scroll',
    deck: 'Why reading one complete, argued essay changes how we debate—and why publishers are rediscovering the quiet power of margins and footnotes.',
    category: 'Opinion & Essays',
    sourceType: 'Cultural Journal',
    publication: 'Folio Quarterly',
    author: 'Clara Hawthorne',
    authorRole: 'Contributing Essayist',
    publishedDate: 'Dec 2, 2026',
    readTime: '6 min read',
    pullQuote: 'Skimming trains us to recognize conclusions we already hold; reading forces us to inhabit the steps an author took to get there.',
    keyTakeaways: [
      'Structured typographic margins and clear section breaks measurably increase full-article completion rates.',
      'Readers return more frequently to publications that respect visual calm over flashing alerts.',
      'Long-form essays anchor community discussion threads with shared factual baselines.'
    ],
    paragraphs: [
      'Look at how most digital pages treat a reader’s eyes: pop-up banners jostling for attention at the ankles, autoplay thumbnails flickering in the periphery, and highlighted snippets begging to be shared before the second paragraph is finished. We built a reading environment optimized for leaving.',
      'Yet whenever an editorial platform strips back the carnival—offering generous margins, crisp serif type set to a humane line width, and room for an argument to breathe—readers stay. They linger over footnotes, argue thoughtfully in responses, and carry ideas across days rather than seconds.',
      'Designing for deep reading is not nostalgia for newsprint; it is an act of civic respect for the person on the other side of the glass.'
    ],
    featuredTier: 'archive'
  },
  {
    id: 'art-subsea-biodiversity',
    slug: 'deep-reef-twilight-zone-discoveries-off-palau',
    title: 'Bioluminescent Corals Mapped in the Twilight Reefs Beneath 120 Meters',
    deck: 'Autonomous benthic rovers capture rare footage of cold-water reef ecosystems thriving far below traditional scuba depth limits.',
    category: 'Science & Climate',
    sourceType: 'Tech & Science',
    publication: 'Terra Archive',
    author: 'Dr. Henrik Lindqvist',
    authorRole: 'Marine Ecology Contributor',
    publishedDate: 'Dec 1, 2026',
    readTime: '5 min read',
    pullQuote: 'Between sunlit shallows and the dark abyss lies a dimly lit band of ocean biodiversity we have barely begun to catalog.',
    keyTakeaways: [
      'Mesophotic reefs between 60m and 150m show surprising thermal buffering during surface bleaching events.',
      'Low-light optical sensors avoid disturbing nocturnal reef behavior during surveys.',
      'Marine sanctuary boundaries are being updated to cover deep-slope habitats.'
    ],
    paragraphs: [
      'Most coral conservation happens where sunlight reaches easily—down to thirty or forty meters, within reach of recreational divers. Below that threshold lies the mesophotic twilight zone, steep limestone walls bathed in faint blue light where specialized corals spread flat like solar dishes to harvest every stray photon.',
      'Using compact tethered rovers equipped with ultra-sensitive monochrome cameras and red-shifted illumination, a joint marine biology expedition spent three weeks surveying steep drop-offs across the western Pacific. The imagery revealed dense gardens of branching gorgonians and fluorescent polyps completely untouched by surface heat spikes.',
      'While deeper reefs cannot single-handedly reseed shallow lagoons, protecting these twilight refuges gives marine biologists vital baselines as ocean temperatures continue to fluctuate.'
    ],
    featuredTier: 'archive'
  },
  {
    id: 'art-creator-coops',
    slug: 'video-journalists-forming-regional-syndication-guilds',
    title: 'Why Video Journalists Are Forming Regional Syndication Guilds',
    deck: 'Independent documentary filmmakers and live-stream reporters pool field gear, legal vetting, and archival licensing to stay solvent.',
    category: 'Independent Media',
    sourceType: 'Independent Media',
    publication: 'The Outpost Dispatch',
    author: 'Devon Brooks',
    authorRole: 'Creator Economy Reporter',
    publishedDate: 'Nov 30, 2026',
    readTime: '6 min read',
    pullQuote: 'Going solo works for commentary; covering a city budget or a flood requires a shared gear locker and someone watching your back.',
    keyTakeaways: [
      'Regional video guilds cut individual insurance and camera-kit overhead by more than half.',
      'Cross-publishing articles alongside live breakdowns drives higher membership conversion.',
      'Guild revenue-sharing contracts guarantee residuals on archival documentary footage.'
    ],
    paragraphs: [
      'Independent solo creators have proven they can command loyal audiences with a single camera and a microphone, yet field journalism carries stubborn physical realities: travel costs, liability insurance, drone permits, and months spent researching stories before a single frame airs.',
      'In Chicago, Atlanta, and Toronto, clusters of independent video reporters are borrowing a page from wire-service history by forming regional syndication guilds. Members share sound mixers, live-U cellular backpacks, and a rotating investigative editor while cross-linking written dispatches with live studio roundtables.',
      'The hybrid format—pairing long-form written articles with deep-dive live broadcasts—lets audiences explore evidence at their own pace while sustaining reporters who cover unglamorous, essential beats.'
    ],
    featuredTier: 'archive'
  }
];
