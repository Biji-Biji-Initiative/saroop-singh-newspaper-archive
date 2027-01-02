/**
 * What the newspapers say about Saroop Singh, in the order it happened.
 *
 * Every line was read from the scan it names in `sources`, not from the typed
 * catalogue, and `doubt` says what the scan leaves open. The front page, the
 * half-mile page and the map all read this one list.
 */
export type Crop = { src: string; width: number; height: number; reads: string };

export type LifeEvent = {
  id: string;
  year: number;
  when: string;
  /** "won" and "ran" need a printed result. "named" is a team or entry list only. */
  kind: "won" | "ran" | "named" | "gave";
  place?: "Kuala Lumpur" | "Seremban" | "Ipoh" | "Singapore";
  headline: string;
  result?: string;
  text: string;
  doubt?: string;
  crop: Crop;
  sources: string[];
  /** A team list or an entry list: told in a few lines, without its cutting. */
  brief?: boolean;
  /** The clipping gives only a name, so this may be another man. */
  maybe?: boolean;
};

const crop = (name: string, width: number, height: number, reads: string): Crop => ({
  src: `/clippings/${name}.webp`,
  width,
  height,
  reads,
});

export const portrait = crop("portrait", 353, 438, "Newspaper photograph of Saroop Singh, a young man with a moustache, in a running vest marked V.I.O.B.A.");
export const portraitCaption = crop("portrait-caption", 329, 61, "Saroop Singh, winner of the half-mile in the Selangor championships, in State record time.");
export const portraitSlug = "1937-07-19_straits-times_saroop-singh-half-mile-winner-state-record-photo";

export const milePhotograph = crop("mile-photograph", 549, 713, "Newspaper photograph of two runners, arms round each other's shoulders. M. Thomas, on the left, wears number 57. Saroop Singh, on the right, wears number 48 and a V.I.O.B.A. vest.");
export const milePhotographCaption = crop("mile-photograph-caption", 543, 40, "M. Thomas and Saroop Singh (V.I.O.B.A.) second and first respectively in the mile race at Kuala Lumpur.");
export const milePhotographSlug = "unknown-date_tribune_mile-race-winners-photo";

/** A scan of the whole page, which is its own best picture. */
export const wholePageSlug = "1937-07-19_straits-times_selangor-athletic-championships-full-page";

export const recordSlug = "1937-07-17_unknown-newspaper_selangor-athletic-championships-sikh-runner-record";
export const recordHeadline = crop("record-headline", 373, 175, "Selangor Athletic Championships. Sikh Runner's State Record For Half-Mile.");

export const life: LifeEvent[] = [
  {
    id: "mile-1936",
    year: 1936,
    when: "18 July 1936",
    kind: "ran",
    headline: "Third in the mile",
    text: "This is our earliest clipping of him. M. Thomas won, Sajjan Singh was second and Saroop Singh was third.",
    doubt: "The clipping doesn't show which sports meeting this was, and the winner's time is hard to read.",
    crop: crop("mile-1936", 283, 60, "1 Mile: M. Thomas, Sajjan Singh, Saroop Singh."),
    sources: ["1936-07-18_straits-times_athletic-results-saroop-singh"],
  },
  {
    id: "mile-1937",
    year: 1937,
    when: "Friday 16 July 1937",
    kind: "won",
    place: "Kuala Lumpur",
    headline: "First in the mile",
    result: "4 min 46 4/5 sec",
    text: "He won it on the first day of the Selangor championships. The half-mile was the next day.",
    crop: crop("mile-1937", 309, 34, "One mile: Saroop Singh; time 4 min 46 4/5 sec."),
    sources: ["1937-07-17_singapore-free-press_selangor-aa-meeting-opens"],
  },
  {
    id: "half-mile-1937",
    year: 1937,
    when: "Saturday 17 July 1937",
    kind: "won",
    place: "Kuala Lumpur",
    headline: "The half-mile record",
    result: "2 min 6 4/5 sec",
    text: "Fauja Singh held the Selangor record. Saroop Singh beat it by one second, and the Straits Times said it was the only record broken at the meeting. It liked how he ran too: “a beautifully easy action and an effortless stride with plenty in reserve at the finish.”",
    crop: recordHeadline,
    // The cutting shown is from the first of these.
    sources: [
      recordSlug,
      "1937-07-18_straits-times_selangor-athletic-meeting-saroop-singh-record",
      portraitSlug,
    ],
  },
  {
    id: "malayan-1937",
    year: 1937,
    when: "July 1937, the week after",
    kind: "named",
    place: "Kuala Lumpur",
    headline: "“A strong opponent”",
    text: "The Malayan championships were next. A columnist signing himself Achilles matched him against Private Clubb, who held the Malayan half-mile record of 2 min 2 sec.",
    doubt: "The archive has no report of that race, so we don't know how he did, or whether he ran.",
    crop: crop("achilles-1937", 380, 88, "Pte. Clubb, holder of the Malayan record 2 min. 2 sec. for the half mile will meet a strong opponent in the Sikh runner, Saroop Singh who broke"),
    sources: ["unknown-date_unknown-newspaper_malaya-tokyo-olympics-saroop-singh-mention"],
  },
  {
    id: "railway-1937",
    year: 1937,
    when: "Monday 2 August 1937",
    kind: "won",
    place: "Kuala Lumpur",
    headline: "First in the mile and the quarter-mile",
    text: "Two wins at the annual sports of the Federated Malay States Railways. The Free Press said he “ran beautifully”.",
    crop: crop("railway-1937", 553, 102, "Saroop Singh, the Selangor half-mile champion, ran beautifully to annex the mile and quarter mile events."),
    sources: [
      "1937-08-03_singapore-free-press_fmsr-annual-sports",
      "1937-08-03_straits-times_fmsr-sports-wong-swee-chew-individual-champion",
    ],
  },
  {
    id: "relay-1938",
    year: 1938,
    when: "June 1938",
    kind: "named",
    brief: true,
    place: "Seremban",
    headline: "Picked to run for Selangor",
    text: "Picked for Selangor's medley relay team against Negri Sembilan. His is the first name.",
    crop: crop("relay-1938", 320, 82, "Medley relay mile: Selangor, Saroop Singh, Thon Gohn Yen, F. De Jong and Mohamed Idris."),
    sources: ["1938-06-17_singapore-free-press_athletic-sports-at-seremban"],
  },
  {
    id: "entries-1938",
    year: 1938,
    when: "8 and 9 July 1938",
    kind: "named",
    brief: true,
    headline: "Entered for three races",
    text: "Entered for the quarter-mile, the half-mile and the mile at the Selangor championships, a year after his record.",
    crop: crop("entries-1938", 257, 63, "One Mile: A. Amafugi, T. E. de Silva, Fauja Singh, Jalal Din, H. Jan, Lum Weng, M. Rhienus, Saroop Singh, A. Theaivendiram, M. Thomas, Wong Fook San."),
    sources: ["1938-06-30_malaya-tribune_saaa-meeting"],
  },
  {
    id: "cross-country-1939",
    year: 1939,
    when: "Sunday 5 February 1939",
    kind: "named",
    brief: true,
    headline: "Number 6, five miles",
    text: "Number 6 for the Selangor Harriers, over five miles against the Police Depot. The Straits Times called it the first inter-club cross-country run to be held in Malaya.",
    crop: crop("cross-country-1939", 268, 101, "Selangor Harriers: 1, M. Thomas 2, R. Henderson, 3, W. E. L. Fletcher, 4, Chia Kim, 5, M. Baharun, 6, Saroop Singh."),
    sources: ["1939-02-03_straits-times_inter-club-cross-country-race"],
  },
  {
    id: "trial-1940",
    year: 1940,
    when: "Saturday 27 January 1940",
    kind: "named",
    brief: true,
    headline: "“Well-known distance runners”",
    text: "The Harriers were due to meet the Police Depot again, over about six miles. The Pinang Gazette put his name first among their “well-known distance runners”.",
    crop: crop("trial-1940", 355, 111, "The Selangor Harriers, however, have a good number of well-known distance runners in Saroop Singh, M. Thomas and Thivenandiram."),
    sources: ["1940-01-27_pinang-gazette-straits-chronicle_six-miles-trial-in-selangor"],
  },
  {
    id: "ipoh-1940",
    year: 1940,
    when: "Saturday 10 February 1940",
    kind: "named",
    brief: true,
    place: "Ipoh",
    headline: "Named for the all-Malayan cross-country",
    text: "Four reports in six days list him for the all-Malayan cross-country. It was to leave Ipoh Town Hall at six in the morning.",
    crop: crop("harriers-1940", 329, 48, "Edgar de Silva, and Saroop Singh, budding long distance runners who are well known in athletic circles."),
    sources: [
      "1940-02-02_straits-times_selangor-harriers-to-compete-at-ipoh",
      "1940-02-03_pinang-gazette-straits-chronicle_selangor-harriers-for-ipoh",
      "1940-02-05_pinang-gazette-straits-chronicle_only-three-teams-entered-for-race",
      "1940-02-07_straits-times_cross-country-race-on-saturday",
    ],
  },
  {
    id: "railway-1940",
    year: 1940,
    when: "Monday 5 August 1940",
    kind: "won",
    headline: "Champion of the railway sports",
    text: "Three years after the mile and the quarter-mile, he took the individual championship cup at the same railway's annual sports.",
    crop: crop("railway-1940", 415, 81, "Saroop Singh won the individual championship cup, while the Mechanical Department won the General Manager's shield for tug-of-war."),
    sources: ["1940-08-07_straits-times_st-john-ambulance-brigade-sports-saroop-singh"],
  },
  {
    id: "cup-1949",
    year: 1949,
    when: "17 April 1949",
    kind: "gave",
    place: "Kuala Lumpur",
    headline: "A cup for the women",
    text: "Mr. Saroop Singh of the Malayan Railway gave a cup for the first Malayan Sikh Ladies Athletic Meet, to be held at Sentul the next weekend.",
    doubt: "The clipping doesn't say he was the runner. The railway fits, so we think it is the same man.",
    crop: crop("cup-1949", 334, 39, "Mr. Saroop Singh, Malayan Railway, Kuala Lumpur, A Cup."),
    sources: ["1949-04-17_indian-daily-mail_first-malayan-sikh-ladies-athletic-meet"],
  },
  {
    id: "tour-1949",
    year: 1949,
    when: "Christmas 1949",
    kind: "named",
    maybe: true,
    place: "Singapore",
    headline: "Off to Singapore",
    text: "A Saroop Singh is on the Selangor Sikh Union's list for a Christmas sports tour.",
    doubt: "The list gives only the name, so it could be another man.",
    crop: crop("tour-1949", 366, 63, "Singh, Kharak Singh, Saroop Singh, G. Mohinder Singh, Ajit Singh."),
    sources: ["1949-12-18_indian-daily-mail_selangor-sikh-sportsmen-singapore-visit"],
  },
  {
    id: "hockey-1953",
    year: 1953,
    when: "June 1953 and November 1954",
    kind: "named",
    maybe: true,
    place: "Kuala Lumpur",
    headline: "Is this him, playing hockey?",
    text: "A Saroop Singh scored twice for the Selangor Sikhs in 1953 and once for the Selangor police in 1954.",
    doubt: "Neither report says he was the runner, so it could be another man. If you know, please tell us.",
    crop: crop("hockey-1953", 452, 140, "Selangor Sikhs beat RAOC 5-2 at hockey today. Alagendra 2, Saroop Singh 2 and Joshi scored for Sikhs."),
    sources: [
      "1953-06-04_singapore-standard_selangor-hockey",
      "1954-11-07_straits-times_johore-police-routed-at-kl",
    ],
  },
];

/** The races where a clipping prints a place for both Saroop Singh and M. Thomas. */
export const withThomas = [
  { race: "The mile", year: "1936", when: "Printed 18 July 1936", his: 3, thomas: 1, source: "1936-07-18_straits-times_athletic-results-saroop-singh" },
  { race: "The half-mile", year: "1937", when: "17 July 1937", his: 1, thomas: 3, source: recordSlug },
  { race: "The mile", year: "no date", when: "No date on the clipping", his: 1, thomas: 2, source: milePhotographSlug },
];

/** The next lines of a cutting that breaks off in the middle of a sentence. */
export const cropAfter: Record<string, Crop> = {
  "unknown-date_unknown-newspaper_malaya-tokyo-olympics-saroop-singh-mention": crop("achilles-1937-end", 285, 77, "the Selangor record with 2 min. 6 4.5 sec. last Saturday. He is reputed to have a beautifully easy action and an effortless stride with plenty of reserve at the finish."),
};

/** Crops for clippings that are not a stop in the story, so their pages open on his name too. */
export const cropBySlug: Record<string, Crop> = {
  ...Object.fromEntries(life.map(event => [event.sources[0], event.crop])),
  "1937-07-18_straits-times_selangor-athletic-meeting-saroop-singh-record": crop("record-result", 287, 35, "880 yards: Saroop Singh 2 min. 6 4/5 sec., a new Selangor record."),
  [recordSlug]: crop("record-praise", 348, 56, "Saroop Singh, the V.I.O.B.A. runner, earned the distinction of being the only competitor to break an existing Selangor record when on Saturday he lowered Fauja Singh's time of 2 min. 7 4/5 sec. for the half-mile by one second. The Sikh has a beautifully easy action and an effortless stride with plenty in reserve at the finish."),
  [portraitSlug]: portraitCaption,
  [wholePageSlug]: crop("page-1937", 618, 384, "The top of page 15 of the Straits Times, Monday 19 July 1937. The headline Sikh Runner's State Record For Half-Mile is on the right, with his photograph below it."),
  "1937-08-03_straits-times_fmsr-sports-wong-swee-chew-individual-champion": crop("railway-1937-times", 322, 51, "Saroop Singh, the Selangor half-mile champion, ran beautifully to annex the mile and quarter mile events."),
  "1940-02-03_pinang-gazette-straits-chronicle_selangor-harriers-for-ipoh": crop("harriers-1940-gazette", 309, 54, "Woodrow, R. S. Daubia, Edgar de Silva, Saroop Singh, A. Thomas, Bahrun, M. Thomas, Thavaraja, Katar Singh and"),
  "1940-02-05_pinang-gazette-straits-chronicle_only-three-teams-entered-for-race": crop("entries-1940", 312, 69, "Selangor Harriers: A. Theivendiram, R. Henderson, Woodrow, R. S. Daubia, E. de Silva, Saroop Singh, A. Thomas, Bahrun, M. Thomas, Thavaraja, Katar"),
  "1937-07-24_morning-tribune_half-mile-record-broken-at-selangor-aaa-meet": crop("record-tribune", 342, 162, "Only one record was broken, the half mile in which Saroop Singh knocked off a second from the existing record of 2 mins. 6 4/5 secs."),
  [milePhotographSlug]: milePhotographCaption,
  "1940-02-07_straits-times_cross-country-race-on-saturday": crop("ipoh-1940", 321, 81, "Selangor Harriers: A. Theivendiram, R. Henderson, Woodrow, R. S. Daubia, E. de Silva, Saroop Singh, A. Thomas, Bahrun, M. Thomas, Thavaraja, Katar Singh, Rajoo."),
  "1954-11-07_straits-times_johore-police-routed-at-kl": crop("hockey-1954", 339, 69, "Selangor scores: Gian Singh (2), Balwant Singh (2), Saroop Singh and Shaw."),
};
