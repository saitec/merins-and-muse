/* Every word and clip on the site. Facts come from Merin's public LinkedIn profile and posts. */
export const LINKEDIN = "https://www.linkedin.com/in/merin-mandanna-41677412/";
const YT = (id: string, t: number) => `https://www.youtube.com/watch?v=${id}&t=${t}s`;

export type Clip = { kind: "video" | "image"; file: string; caption: string; source: string; href: string };
const video = (file: string, caption: string, source: string, id: string, t: number): Clip => ({ kind: "video", file, caption, source, href: YT(id, t) });
const image = (file: string, caption: string, source: string, href: string): Clip => ({ kind: "image", file, caption, source, href });

export const META: Clip[] = [
  image("spark_blog", "Building with Muse Spark on the Meta Model API", "Meta for Developers", "https://developer.meta.com/ai/resources/blog/build-with-muse-spark/"),
  video("fal_1", "fal, one of the launch partners", "fal", "fcBfGnpUKjI", 0),
  image("model_api", "The Meta Model API home page", "Meta for Developers", "https://developer.meta.com/ai/products/meta-model-api/"),
  video("fal_2", "Calling models through fal", "fal", "fcBfGnpUKjI", 10),
];
export const MUSE: Clip[] = [
  video("muse_tv9", "Muse on the evening news", "TV9 Bharatvarsh", "YYh4NaZJ96c", 91),
  image("muse_india", "Muse is now in India, 15 December 2026", "Meta Newsroom", "https://about.fb.com/news/2026/12/muse-is-now-in-india-and-connects-people-with-the-brands-they-love-and-use-daily/"),
  image("muse_bt", "Business Today on the launch", "Business Today", "https://www.businesstoday.in/technology/news/story/meta-muse-ai-arrives-in-india-on-ios-book-trips-order-food-and-handle-everyday-tasks-573628-2026-12-16"),
];
export const SCHUMI: Clip[] = [
  video("schumi_rain", "Schumacher's first win for Ferrari, Spain 1996", "Formula 1", "qG5S8T-iwUg", 28),
  video("schumi_podium", "On the top step in Barcelona", "Formula 1", "qG5S8T-iwUg", 55),
];
export const CAPI: Clip[] = [
  video("capi_1", "The Conversions API, explained by Meta", "Meta for Business", "sGLWd28YUjk", 10),
  image("capi", "About the Conversions API", "Meta Business Help Center", "https://www.facebook.com/business/help/2041148702652965"),
  video("capi_2", "How a shop's data reaches Meta", "Meta for Business", "sGLWd28YUjk", 16),
];
export const PUMA: { name: string; year: string; line: string; clips: Clip[] }[] = [
  { name: "Suede Gully", year: "2017", line: "Street art, dance and hip-hop in four languages. Shortlisted from India for Cannes Lions 2018.", clips: [
    video("gully_bmx", "The Suede Gully film", "PUMA", "6Twmltjg5Ks", 64),
    image("gully_cannes", "On the Cannes Lions 2018 shortlist", "exchange4media", "https://www.exchange4media.com/cannes-lions-news/cannes-lions-2018-ddb-mudra-nominates-puma-suede-gully-and-project-free-period-90480.html"),
    video("gully_rangoli", "Street dance on a rangoli", "PUMA", "6Twmltjg5Ks", 139),
    image("gully_drum", "The Drum on the four-language push", "The Drum", "https://www.thedrum.com/news/2017/11/07/puma-integrates-indian-graffiti-street-dance-and-hip-hop-four-languages-woo"),
  ] },
  { name: "one8", year: "2017", line: "Virat Kohli's own line with PUMA, starting with the Basket Classic one8 sneaker.", clips: [
    video("one8", "one8 by Virat Kohli", "one8", "B5SznGUnGyw", 9),
  ] },
  { name: "En Pointe", year: "2018", line: "Ballet walks into the gym. Average daily sales units went up 52%.", clips: [
    video("enpointe_1", "En Pointe with Disha Patani and Bani J", "PUMA", "F_CiXKRAPCQ", 22),
    video("enpointe_2", "Ballet meets the gym", "PUMA", "F_CiXKRAPCQ", 51),
  ] },
  { name: "Propah Lady", year: "2020", line: "A YouTube Works India Award in 2021, and gold at the ET Shark Awards.", clips: [
    video("propah_1", "The Propah Lady film", "PUMA", "xoVhnuCzHdA", 3),
    image("propah_ytworks", "YouTube Works Awards India 2021 winners", "afaqs!", "https://www.afaqs.com/news/advertising/winners-of-youtube-works-awards-india-2021-announced"),
    video("propah_2", "Women who show up and play hard", "PUMA", "xoVhnuCzHdA", 85),
    image("propah_digitas", "The campaign, told by its agency", "Digitas India", "https://www.digitas.com/en-in/work/puma-india-propah-lady"),
  ] },
];
export const LOOP: Clip[] = [
  video("loop_rb_car", "PUMA and Red Bull Racing show their 2016 look", "PUMA", "N1MwmMj3n2U", 57),
  video("loop_rb_suit", "The 2016 race kit", "PUMA", "N1MwmMj3n2U", 63),
];
export const ISRO: Clip[] = [video("isro_launch", "An ISRO PSLV leaving Sriharikota", "euronews", "E0ps9C1tJ_w", 1)];
export const LAOS: Clip[] = [
  video("laos_1", "Laos: rice terraces and river towns", "BucketListly", "O61x3vre_fA", 60),
  video("laos_2", "Laos: hills in the morning mist", "BucketListly", "O61x3vre_fA", 96),
];

export const MODEL_PARTNERS = ["Cursor", "Cognition", "Cline", "Vercel", "OpenRouter", "OpenCode", "Cloudflare"];
export const MUSE_PARTNERS = ["Zomato", "Swiggy", "Blinkit", "Instamart", "Swiggy Dineout", "bigbasket", "MakeMyTrip", "ixigo", "Paytm Travel", "BookMyShow", "District", "Aditya Birla Lifestyle Brands", "Urban Company", "Uber Parcel", "Curefit", "Practo", "Orange Health Labs", "Ultrahuman", "Woohoo Gifting"];

export const YEARS: [string, string, string][] = [
  ["2009", "ISRO", "Intern, databases"],
  ["2010", "HDFC Bank", "Intern"],
  ["2012", "EY", "Intern, clean tech"],
  ["2013", "EY", "Consultant"],
  ["2014", "PUMA", "Retail business analyst"],
  ["2016", "LOOP, Salzburg", "Social media marketing manager"],
  ["2017", "PUMA", "Digital marketing"],
  ["2020", "PUMA", "Senior manager, digital and social"],
  ["2021", "Meta", "Client partner, eCommerce and retail"],
  ["2025", "Meta", "AI partnerships"],
];

/** the toy box, in shelf order */
export const BOX: [string, string][] = [
  ["arrow", "Arrow"], ["puma", "PUMA"], ["hand", "Pointing hand"], ["meta", "Meta"], ["caret", "Text caret"], ["bulb", "Bulb"],
  ["ferrari", "Ferrari"], ["lens", "Zoom"], ["mercedes", "Mercedes"], ["sneaker", "Sneaker"], ["bmw", "BMW"], ["hourglass", "Hourglass"],
  ["ey", "EY"], ["helmet", "Helmet"], ["redbull", "Red Bull"], ["plane", "Plane"], ["isro", "ISRO"], ["bowl", "Pad thai"],
  ["play", "Play button"], ["fal", "fal"], ["speaker", "Speaker"], ["f1", "Formula 1"], ["envelope", "Envelope"], ["move", "Move"],
];
