-- English translation of the content published on 2026-12-15. Idempotent: it
-- only sets i18n.en, the French columns are left untouched.

-- Home sections ---------------------------------------------------------------
update public.sections set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$The essence of visual refinement.$t$,
  'body', $t$We help companies, brands and individuals build a strong, modern and impactful visual communication.$t$
)) where id = 1;
update public.sections set i18n = jsonb_build_object('en', jsonb_build_object(
  'eyebrow', $t$About us$t$,
  'title', $t$A creative agency at the service of brands.$t$,
  'body', $t$A creative agency based in Lomé, Nova Graphik builds strong, lasting visual identities: art direction, graphic design, motion design, web and audiovisual production. Our ambition: to become a benchmark in West Africa by turning our clients' ideas into concrete, high-performing and meaningful projects.$t$
)) where id = 2;
update public.sections set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Everything digital$t$,
  'body', $t$From brand identity to motion design, we cover your entire visual communication.$t$
)) where id = 3;
update public.sections set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Our creative universe$t$,
  'body', $t$A selection of our recent work.$t$
)) where id = 4;
update public.sections set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$The Nova team$t$,
  'body', $t$A multidisciplinary team that puts its creativity and eye for detail at the service of your success.$t$
)) where id = 5;

-- Team -------------------------------------------------------------------------
update public.team_members set i18n = jsonb_build_object('en', jsonb_build_object(
  'role', $t$Graphic designer at NOVA$t$,
  'bio', $t$A passionate graphic designer with solid expertise in visual design, I bring creative and strategic solutions to my clients' projects. My approach combines aesthetics, efficiency and innovation to create visuals that stand out and communicate each brand's identity effectively. With command of a wide range of design tools and an artistic sensibility, I am committed to delivering impactful, high-quality projects.$t$
)) where id = 1;
update public.team_members set i18n = jsonb_build_object('en', jsonb_build_object(
  'role', $t$Video editor · YouTube Shorts at NOVA$t$,
  'bio', $t$A passionate video editor with solid expertise in creating and optimising audiovisual content, I help my clients produce dynamic, striking and strategic projects. My approach is to turn every idea into a captivating video, combining pace, storytelling and visual quality to convey each brand's message and identity effectively. Thanks to my command of editing tools and my eye for detail, I am committed to producing modern, engaging, high-value content for social media, digital marketing and professional projects.$t$
)) where id = 2;
update public.team_members set i18n = jsonb_build_object('en', jsonb_build_object(
  'role', $t$Web & Web3 developer at NOVA$t$,
  'bio', $t$EKLOU Komla Etonam Georges is a Web & Web3 developer based in Lomé, holding a Bachelor's degree in Computer Science, Application Development (UCAO-UUT). He works with modern technologies such as Vue.js, Nuxt.js, TypeScript, TailwindCSS, Node.js and WordPress, as well as blockchain development with Solidity. His internships strengthened his skills in front-end integration, application development and data analysis. Curious and driven by continuous learning, he aims to contribute to innovative solutions that bring together the modern web and decentralised architectures.$t$
)) where id = 3;
update public.team_members set i18n = jsonb_build_object('en', jsonb_build_object(
  'role', $t$Director at NoVa$t$,
  'bio', $t$Director and director of photography. Camera operator, editor and lighting technician: Eliezer handles the filming and post-production of the agency's reports, corporate films and music videos.$t$
)) where id = 4;
update public.team_members set i18n = jsonb_build_object('en', jsonb_build_object(
  'role', $t$Marketing manager & community manager$t$,
  'bio', $t$Marketing manager and community manager at Nova. Trained in human resources management, photographer and videographer, Daniel leads the agency's digital presence strategy and brand image. Also a model and musician in his spare time.$t$
)) where id = 5;
update public.team_members set i18n = jsonb_build_object('en', jsonb_build_object(
  'role', $t$Camera operator$t$
)) where id = 6;
update public.team_members set i18n = jsonb_build_object('en', jsonb_build_object(
  'role', $t$Role$t$
)) where id = 7;

-- Portfolio --------------------------------------------------------------------
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Logos & identities$t$, 'category', $t$Logo$t$,
  'description', $t$A selection of logos and identity applications created for the brands Nova works with.$t$
)) where id = 1;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Flyers & posters$t$, 'category', $t$Flyers$t$,
  'description', $t$Commercial posters and event flyers: restaurants, launches, seasonal campaigns.$t$
)) where id = 2;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Motion design$t$, 'category', $t$Motion design....COMING$t$,
  'description', $t$Brand packaging, teasers and editorial covers: short formats for social media and brand campaigns.$t$
)) where id = 3;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Photo shoots & art direction$t$, 'category', $t$Event photography$t$,
  'description', $t$Art direction and editorial photography: fashion, beauty, product campaigns.$t$
)) where id = 4;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Audiophile e-commerce$t$, 'category', $t$Web project$t$,
  'description', $t$Premium audio e-commerce: polished product page, cart and checkout flow, high-end interface.$t$
)) where id = 5;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Pomodoro App$t$, 'category', $t$Web project$t$,
  'description', $t$Productivity app: Pomodoro timer, tracking of work cycles and breaks.$t$
)) where id = 6;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$CNC Portal$t$, 'category', $t$Web project$t$,
  'description', $t$Industrial business portal: CNC operations management, dashboard and workflow orchestration.$t$
)) where id = 7;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Orga Africa$t$, 'category', $t$Web project$t$,
  'description', $t$Orga Africa's corporate website: institutional communication and presentation of its activities.$t$
)) where id = 8;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Social media videos$t$, 'category', $t$Social media videos$t$
)) where id = 9;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Event coverage$t$, 'category', $t$Events$t$
)) where id = 10;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Graphic designer$t$, 'category', $t$Portfolio$t$,
  'description', $t$This portfolio brings together a selection of my projects, delivered or in progress: visual identities, posters and event campaigns, UX/UI mockups and videos. For each one you will find the context, the approach taken and the tools used.$t$
)) where id = 11;
update public.portfolio_items set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Web & Web3 developer$t$, 'category', $t$Portfolio$t$,
  'description', $t$I make technical systems clear, reliable and ready to be used by real people.$t$
)) where id = 12;

-- Navigation -------------------------------------------------------------------
update public.nav_items set i18n = jsonb_build_object('en', jsonb_build_object('label', $t$Home$t$)) where id = 1;
update public.nav_items set i18n = jsonb_build_object('en', jsonb_build_object('label', $t$Portfolio$t$)) where id = 2;
update public.nav_items set i18n = jsonb_build_object('en', jsonb_build_object('label', $t$Blog$t$)) where id = 3;
update public.nav_items set i18n = jsonb_build_object('en', jsonb_build_object('label', $t$Contact$t$)) where id = 4;
update public.nav_items set i18n = jsonb_build_object('en', jsonb_build_object('label', $t$Partners$t$)) where id = 5;
update public.nav_items set i18n = jsonb_build_object('en', jsonb_build_object('label', $t$Pricing$t$)) where id = 6;
update public.nav_items set i18n = jsonb_build_object('en', jsonb_build_object('label', $t$Promotions$t$)) where id = 8;

-- Services ---------------------------------------------------------------------
update public.services set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Visual identity$t$, 'description', $t$Logos, brand guidelines & tailor-made rebranding.$t$)) where id = 1;
update public.services set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Print media$t$, 'description', $t$Business cards, flyers, brochures, banners & roll-ups.$t$)) where id = 2;
update public.services set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Social media$t$, 'description', $t$Consistent visuals & packs for your campaigns.$t$)) where id = 3;
update public.services set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Motion design$t$, 'description', $t$Animations, teasers & video editing.$t$)) where id = 4;
update public.services set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$3D / 2D$t$, 'description', $t$3D & 2D modelling and design.$t$)) where id = 5;
update public.services set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Photo & reportage$t$, 'description', $t$Professional photography & audiovisual reportage.$t$)) where id = 6;
update public.services set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Web & UX/UI$t$, 'description', $t$Mockups for showcase & e-commerce websites.$t$)) where id = 7;
update public.services set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Email marketing$t$, 'description', $t$Campaign & email signature design.$t$)) where id = 8;

-- Articles ---------------------------------------------------------------------
update public.articles set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Why a strong visual identity changes everything$t$,
  'category', $t$Visual identity$t$,
  'date', $t$June 6, 2026$t$,
  'excerpt', $t$Logo, colours, typefaces: how a consistent identity builds trust and makes your brand memorable.$t$,
  'body', $t$A visual identity is more than a nice logo. It is the full set of signs (colours, typefaces, shapes, tone) that make your brand recognisable at a glance, before anyone has even read its name.

At Nova Graphik, we build identities that tell a story and stand the test of time. It all starts with a diagnosis: who are you, who are you talking to, what sets you apart? From there come a logo, a palette, typefaces and usage guidelines that keep every one of your materials consistent.

A consistent brand inspires trust, and trust turns a curious visitor into a client.$t$
)) where id = 1;
update public.articles set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Print still leaves a lasting impression$t$,
  'category', $t$Print media$t$,
  'date', $t$May 30, 2026$t$,
  'excerpt', $t$In an all-digital age, a well-crafted business card or a well-printed flyer creates a tangible, lasting impression.$t$,
  'body', $t$People have been announcing the death of print for twenty years. Yet holding a beautiful business card, leafing through a printed brochure or receiving a carefully made flyer leaves a mark that a screen cannot.

Physical media engage touch, texture, the detail of a laminated finish or a heavy paper stock. They signal seriousness and care. We design business cards, flyers, brochures, banners and roll-ups made for printing: sharp visuals, controlled margins, print-ready files.

Print and digital are not opposites: they reinforce each other. A strong identity works just as well on screen as on paper.$t$
)) where id = 2;
update public.articles set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Social media: the consistency that grows your brand$t$,
  'category', $t$Social media$t$,
  'date', $t$May 22, 2026$t$,
  'excerpt', $t$Visuals aligned with your brand guidelines turn a simple news feed into a true brand showcase.$t$,
  'body', $t$On Instagram, Facebook or TikTok, your brand is won or lost in a few seconds. A consistent feed (same colours, same tone, same codes) instantly comes across as professional.

We create consistent visual packs for your campaigns: posts, banners, carousels, covers. Each format respects your identity while being designed for its network and its audience.

Regularity beats quantity: a few flawless, recognisable visuals are worth more than an avalanche of mismatched posts. That is how you build a community that recognises you.$t$
)) where id = 3;
update public.articles set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Motion design, the way to grab attention$t$,
  'category', $t$Motion design$t$,
  'date', $t$May 14, 2026$t$,
  'excerpt', $t$In under 30 seconds, a well-paced animation tells what a text would need a full page to explain.$t$,
  'body', $t$Movement catches the eye. On networks saturated with content, a short, well-paced animation grabs attention where a still image goes unnoticed.

Motion design stages your message: an animated logo, a product teaser, a dynamic story, a short edit. The point is not to overdo it, but to serve the information: pace, readability and an ending that sticks.

We produce brand packaging, teasers and edits designed for short formats. A few well-built seconds are worth more than a long video nobody watches to the end.$t$
)) where id = 4;
update public.articles set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$3D for your products and packaging$t$,
  'category', $t$3D / 2D$t$,
  'date', $t$May 6, 2026$t$,
  'excerpt', $t$Visualising a product or packaging in 3D before production saves time and money, and adds impact.$t$,
  'body', $t$3D is no longer reserved for big studios. It lets you show a product from its best angle, test packaging before printing or create visuals that would be impossible to photograph.

A 3D render gives you full control: light, material, angle, staging. Ideal for a product launch, a premium e-commerce page or a campaign where every detail counts.

We model and create in 3D as well as 2D, from concept to final visual, to give your products a presence that matches your ambitions.$t$
)) where id = 5;
update public.articles set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$A successful product shoot: tips from the pros$t$,
  'category', $t$Photo & reportage$t$,
  'date', $t$April 28, 2026$t$,
  'excerpt', $t$Light, framing, art direction: what turns a simple photo into an image that sells.$t$,
  'body', $t$A good product photo is never improvised. It starts with an intention: what should people feel when they look at this image? Light, setting and angles all follow from that.

Light is king: soft to bring out a texture, contrasted to add drama. Framing tells the story: a wide shot for the atmosphere, a macro for the detail that makes the difference. Art direction keeps everything consistent with your brand.

From still life to event coverage, we capture images that do more than show: they make people want.$t$
)) where id = 6;
update public.articles set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$A showcase website that converts: UX/UI fundamentals$t$,
  'category', $t$Web & UX/UI$t$,
  'date', $t$April 18, 2026$t$,
  'excerpt', $t$A beautiful website is not enough: it has to guide visitors, inspire trust and invite them to act.$t$,
  'body', $t$A showcase website is often the first contact with your brand. Within seconds, visitors decide whether to stay or leave. Design makes the first impression, experience makes them stay.

The fundamentals: a clear hierarchy, a message that is understood immediately, smooth navigation, short loading times and visible calls to action. All of it on mobile as much as on desktop.

We design showcase and e-commerce website mockups that combine aesthetics and efficiency, because a website should look good, but above all turn visitors into clients.$t$
)) where id = 7;
update public.articles set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Email marketing: turn your subscribers into clients$t$,
  'category', $t$Email marketing$t$,
  'date', $t$April 10, 2026$t$,
  'excerpt', $t$Well designed, email remains one of the most profitable channels to build loyalty and sell.$t$,
  'body', $t$Email is not dead, far from it. It is even one of the channels with the best return on investment, as long as it is well thought out.

A good email starts with a subject line that makes people want to open it, offers a clear design in your brand colours, a single message and an obvious call to action. Restraint and consistency matter more than effects.

From email signatures to full campaigns, we design emails that strengthen your image and get results, without ending up in spam.$t$
)) where id = 8;

-- Testimonials -----------------------------------------------------------------
update public.testimonials set i18n = jsonb_build_object('en', jsonb_build_object(
  'quote', $t$Thanks to Nova Graphik, our brand image came to life with visuals that truly tell our story.$t$,
  'author_role', $t$Marketing director$t$)) where id = 1;
update public.testimonials set i18n = jsonb_build_object('en', jsonb_build_object(
  'quote', $t$A remarkable eye for detail. The rebranding transformed how the market sees us.$t$,
  'author_role', $t$Founder$t$)) where id = 2;
update public.testimonials set i18n = jsonb_build_object('en', jsonb_build_object(
  'quote', $t$Responsive, creative and professional. Our social media campaigns have never been so consistent.$t$,
  'author_role', $t$Communications manager$t$)) where id = 3;

-- Pricing grid -----------------------------------------------------------------
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Visual identity$t$, 'name', $t$Professional logo$t$, 'description', $t$Tailor-made design (2 to 3 proposals, HD + vector files)$t$)) where id = 1;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Visual identity$t$, 'name', $t$Complete brand guidelines$t$, 'description', $t$Colours, typefaces, logo variations, usage guide$t$)) where id = 2;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Visual identity$t$, 'name', $t$Rebranding (identity redesign)$t$, 'description', $t$Complete modernisation of your visual image$t$)) where id = 3;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Print media$t$, 'name', $t$Business card$t$, 'description', $t$Design only (HD + vector files)$t$)) where id = 4;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Print media$t$, 'name', $t$Business card + printing$t$, 'description', $t$Design + printing on 300 g laminated stock, 100 copies$t$)) where id = 5;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Print media$t$, 'name', $t$A5 flyer (design + printing)$t$, 'description', $t$Design + fully finished laminated A5 printing, 100 FCFA per unit (from 500 copies)$t$, 'price', $t$50 000 / 500 copies$t$)) where id = 6;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Print media$t$, 'name', $t$A4 flyer (design + printing)$t$, 'description', $t$Design + fully finished laminated A4 printing, 150 FCFA per unit (from 500 copies)$t$, 'price', $t$75 000 / 500 copies$t$)) where id = 7;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Print media$t$, 'name', $t$Brochure / Catalogue$t$, 'description', $t$Layout of 4 to 12 pages$t$)) where id = 8;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Print media$t$, 'name', $t$Banner stand / Roll-up$t$, 'description', $t$Design + fully finished printing, ready to display$t$)) where id = 9;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Print media$t$, 'name', $t$Banner (design only)$t$, 'description', $t$Graphic design, print-ready file$t$)) where id = 10;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Digital media$t$, 'name', $t$Social media visual$t$, 'description', $t$Post or banner (Facebook, Insta, TikTok…)$t$)) where id = 11;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Digital media$t$, 'name', $t$Social media pack (10 visuals)$t$, 'description', $t$Consistent visuals for a campaign or a month$t$)) where id = 12;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Digital media$t$, 'name', $t$Photo editing / Pro retouching$t$, 'description', $t$Adjustments, cut-outs, creative compositing$t$)) where id = 13;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Digital media$t$, 'name', $t$Short animation / teaser (motion)$t$, 'description', $t$10 to 30 second animation$t$)) where id = 14;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Web & digital design$t$, 'name', $t$Website mockup (UI/UX)$t$, 'description', $t$Complete design of a showcase or e-commerce website$t$)) where id = 15;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Web & digital design$t$, 'name', $t$Web banner / digital ad$t$, 'description', $t$For a website or a sponsored campaign$t$)) where id = 16;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Web & digital design$t$, 'name', $t$Email marketing / email signature$t$, 'description', $t$Professional, personalised design$t$)) where id = 17;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Other services$t$, 'name', $t$Invitation card / Menu / Certificate$t$, 'description', $t$Elegant, tailor-made design$t$)) where id = 18;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Other services$t$, 'name', $t$Calendar / Diary / Planner$t$, 'description', $t$Personalised design$t$)) where id = 19;
update public.pricing_items set i18n = jsonb_build_object('en', jsonb_build_object('group_title', $t$Other services$t$, 'name', $t$Large-format event poster$t$, 'description', $t$For printing or digital display$t$, 'price', $t$On quote$t$)) where id = 20;

update public.pricing_formulas set i18n = jsonb_build_object('en', jsonb_build_object('name', $t$Basic$t$, 'features', jsonb_build_array($t$Simple logo$t$, $t$1 proposal$t$, $t$HD files$t$))) where id = 1;
update public.pricing_formulas set i18n = jsonb_build_object('en', jsonb_build_object('name', $t$Standard$t$, 'features', jsonb_build_array($t$Logo + brand guidelines$t$, $t$2 proposals$t$, $t$Vector files$t$, $t$Business cards$t$))) where id = 2;
update public.pricing_formulas set i18n = jsonb_build_object('en', jsonb_build_object('name', $t$Premium$t$, 'features', jsonb_build_array($t$Complete identity$t$, $t$3 proposals$t$, $t$Social media pack$t$, $t$Website mockup$t$))) where id = 3;

-- Promotions -------------------------------------------------------------------
update public.promotions set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$WEEKEND PROMO$t$,
  'category', $t$Flyer$t$,
  'valid_until', $t$July 11, 2026$t$,
  'body', $t$Take advantage of our special offer!
NOVA supports your online presence with an exceptional 10% discount on the creation of your website.

👉 This promotion applies to any order placed directly on our website.
Don't miss the chance to bring your digital projects to life with a modern, high-performing solution tailored to your needs.

📌 NOVA, your partner for an effective, professional web presence.$t$,
  'details', $t$What you get

A modern website, customised to your needs.

Professional, responsive design (adapted to phones, tablets and computers).

Optimised for smooth navigation and greater visibility.

Support and advice to showcase your business online.$t$,
  'conditions', $t$Offer conditions

Valid only for orders placed directly on our official website.

Discount applied immediately to the total amount of the service.

Limited-time offer (1 month).$t$
)) where id = 1;
update public.promotions set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$Back-to-school offer −20%$t$,
  'category', $t$Poster$t$,
  'subtitle', $t$The back-to-school offer by Nova Graphik$t$,
  'valid_until', $t$September 30, 2026$t$,
  'body', $t$Take advantage of our special offer on all our visual communication services.$t$,
  'details', $t$Take advantage of our special back-to-school offer on all services. Show one of the Nova promo codes below when you order to get the discount. Can be combined with the menu of the day.$t$,
  'conditions', $t$Offer valid until September 30, 2026. Cannot be combined with other promotions. While stocks last.$t$,
  'codes', jsonb_build_array(
    jsonb_build_object('label', $t$-20% off the bill$t$, 'description', $t$Valid on site, drinks excluded, until September 30.$t$),
    jsonb_build_object('label', $t$2-for-1 menu$t$, 'description', $t$One free menu for every menu bought, weekday lunchtimes.$t$)
  )
)) where id = 2;
update public.promotions set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$New event flyer$t$, 'category', $t$Flyer$t$)) where id = 3;
update public.promotions set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Animated Instagram story$t$, 'category', $t$Story$t$)) where id = 4;
update public.promotions set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Responsive web banner$t$, 'category', $t$Banner$t$)) where id = 5;
update public.promotions set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Premium packaging$t$, 'category', $t$Packaging$t$)) where id = 6;
update public.promotions set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Elegant business card$t$, 'category', $t$Business card$t$)) where id = 7;
update public.promotions set i18n = jsonb_build_object('en', jsonb_build_object('title', $t$Social media post$t$, 'category', $t$Social post$t$)) where id = 8;
update public.promotions set i18n = jsonb_build_object('en', jsonb_build_object(
  'title', $t$New promotion$t$,
  'category', $t$Flyer$t$,
  'body', $t$✨ About the poster
This promotional poster for Dely Beauty House showcases the world of beauty and well-being with an elegant, dynamic composition. In the centre, a radiant client is surrounded by hands presenting varied, refined nail art creations, symbolising the range of services on offer. The colours and details catch the eye immediately, reinforcing the idea of creativity and personalised care.

The main message announces exceptional offers for the salon's 4th anniversary:

50% off massages

50% off nail care

25% off pedicures

25% off eyelash extensions

📅 Valid from August 21 until the end of September, this visual campaign conveys both the modernity and the friendliness of the beauty house, inviting clients to enjoy quality treatments at reduced prices.$t$,
  'details', $t$🎨 **About the promotional poster**
The **Dely Beauty House** poster stands out with a visual composition centred on the world of feminine beauty. In the foreground, a client highlighted by her elegant hairstyle and eyelash extensions draws attention. Around her, several hands present varied nail art creations: coloured polishes, artistic patterns and sophisticated decorations, illustrating the diversity and creativity of the services offered.

The poster's text is clear and well structured:
- The title **"Promo at Dely Beauty House"** immediately announces what it is about.
- The mention of the **4th anniversary** underlines the special occasion and adds a festive touch.
- The offers are clearly highlighted:
  - **50% off massages**
  - **50% off nail care**
  - **25% off pedicures**
  - **25% off eyelash extensions**

📅 The validity period is clearly stated: from **August 21 until the end of September**, encouraging clients to take advantage of the promotions quickly.
📍 The address is given (**Amétonsimé, near Avedji Zion-To**) along with the contact numbers (+228 93139527 / 93000590), making it easy to book an appointment.

The poster combines **visual appeal** and **practical information**, creating an attractive piece that reflects the salon's professionalism and friendliness.$t$
)) where id = 9;

-- Settings (footer texts, tagline) ---------------------------------------------
insert into public.settings (key, value) values
  ('tagline_en', $t$The essence of refinement$t$),
  ('footer_description_en', $t$Visual communication agency: identity, print, digital & motion design.$t$),
  ('footer_newsletter_title_en', $t$Subscribe$t$),
  ('footer_newsletter_text_en', $t$Get our latest projects.$t$),
  ('footer_copyright_en', $t$© 2026 Nova Graphik. All rights reserved.$t$)
on conflict (key) do update set value = excluded.value;
