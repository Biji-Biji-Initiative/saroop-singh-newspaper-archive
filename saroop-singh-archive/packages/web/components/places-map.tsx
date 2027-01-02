import Link from "next/link";
import { unbroken } from "@/components/clipping";
import { life } from "@/data/knowledge/chapters";

// Coastline: Natural Earth 1:10m land, public domain, cut to the peninsula and simplified.
const coast = "M186,0 199,9 219,9 224,5 235,7 232,3 226,1 231,0 255,11 280,49 314,75 318,75 318,73 316,73 319,72 333,77 337,82 351,108 362,115 366,122 402,146 421,173 444,214 446,240 444,246 449,264 444,273 444,277 438,283 442,300 440,299 438,301 437,315 433,319 438,333 445,342 444,345 447,344 442,358 445,375 443,403 451,416 463,428 470,431 475,430 483,443 483,449 494,461 497,470 496,476 510,497 511,508 514,511 515,510 518,515 524,531 528,548 526,558 516,560 509,557 505,546 514,540 510,540 504,544 495,530 500,540 500,550 496,553 483,547 469,550 459,560 454,557 454,562 451,568 444,561 440,548 436,541 403,523 392,520 383,510 369,509 364,501 355,493 355,490 348,486 315,471 304,461 299,459 298,456 292,453 286,456 284,447 280,443 277,436 254,429 239,413 228,410 230,406 228,404 237,395 236,387 232,383 229,368 223,361 219,359 210,348 204,333 193,326 188,319 181,316 184,310 178,311 171,307 170,297 187,293 186,291 177,293 176,285 167,278 163,279 161,270 156,263 164,239 159,238 159,234 166,228 160,228 159,221 163,219 161,218 161,216 157,215 157,210 155,207 149,208 151,204 144,203 136,187 141,182 143,176 142,170 143,166 138,156 138,145 135,137 134,128 137,129 138,127 136,126 137,114 135,94 124,73 115,62 112,49 109,47 110,42 108,41 106,44 99,35 96,36 96,29 94,29 87,19 82,18 80,13 68,7 69,1 71,0ZM194,512 194,507 188,491 182,483 180,474 184,467 188,465 205,466 206,473 231,493 232,503 237,518 242,524 256,529 274,529 301,551 311,556 315,564 314,570 319,575 320,593 327,600 0,600 0,331 43,357 56,371 75,377 85,390 86,394 89,393 98,400 99,404 99,416 95,425 99,428 101,435 103,433 101,427 97,425 102,422 105,422 109,438 112,442 112,429 116,425 121,424 127,435 131,439 138,459 143,468 156,479 161,482 166,482 181,491 187,498 190,509ZM493,595 495,600 488,600 483,596 483,594 486,595 487,592ZM78,71 83,66 82,73 82,76 80,78 77,73ZM443,594 443,596 435,595 430,589 432,584 437,582 439,589ZM513,579 512,590 509,588 508,596 494,594 489,588 490,585 494,587 493,581 498,582 502,576 507,582 508,576ZM521,416 521,423 516,424 512,420 511,416 514,415 514,408 517,406ZM131,150 134,153 129,169 118,168 119,165 119,155 118,149 121,151 127,148ZM90,59 91,62 86,66 82,63 73,69 72,60 65,57 64,51 77,53 84,50 83,48 91,56ZM67,43 66,46 60,37 63,28 66,23 68,28 70,39ZM578,592 583,593 584,598 582,599ZM25,38 26,39 22,41 16,40ZM233,390 233,394 227,398 230,389ZM410,600 392,600 376,591 364,594 362,593 371,580 379,579 403,591ZM564,585 564,600 541,600 541,598 545,597 545,593 547,592 544,589 530,595 523,593 522,586 530,582 533,577 538,577 539,575 549,577 556,572 557,581ZM346,571 344,587 346,598 342,600 334,600 326,591 323,585 323,578 323,573 319,565 321,554 328,555ZM495,556 499,558 494,563 481,569 474,565 463,563 470,552 482,550ZM349,559 350,567 347,568 332,554 309,547 300,536 300,533 305,532 314,537 333,539 345,543 348,546ZM479,597 479,599 475,594 476,590 478,590ZM166,474 167,478 162,473 163,472ZM223,399 225,398 224,404ZM158,274 157,276 154,273 154,269 154,268 157,270ZM402,116 402,118 399,119 399,114ZM32,39 32,43 30,44 27,38ZM349,600 346,584 348,582 355,582 361,589 360,594 365,595 375,594 385,600ZM271,489 277,500 273,506 271,517 264,523 259,524 252,523 245,518 239,502 241,491 247,488 254,489 264,482ZM479,597 479,599 475,594 476,590 478,590ZM166,474 167,478 162,473 163,472ZM223,399 225,398 224,404ZM158,274 157,276 154,273 154,269 154,268 157,270ZM402,116 402,118 399,119 399,114ZM32,39 32,43 30,44 27,38Z";

const places = [
  { name: "Ipoh", x: 208.5, y: 235.3 },
  { name: "Kuala Lumpur", x: 268, y: 381.1 },
  { name: "Seremban", x: 293.1, y: 422.4 },
  { name: "Singapore", x: 483.8, y: 566 },
] as const;

/** In the film the places light up one after another, Kuala Lumpur first. */
const lit = (index: number) => (places[index].name === "Kuala Lumpur" ? 0 : index < 1 ? 1 : index);

const anchor = (name: string) => `at-${name.toLowerCase().replace(/ /g, "-")}`;

export function PlacesMap() {
  return (
    <div className="film-map grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-center md:gap-14">
      <svg
        viewBox="118 168 432 430"
        role="group"
        aria-label="Map of the Malay Peninsula marking Ipoh, Kuala Lumpur, Seremban and Singapore. Kuala Lumpur is filled in: every result with a place on it is from there."
        className="block w-full rounded bg-[#26332c]"
      >
        <path d={coast} fill="#f6f1e8" stroke="#17241d" strokeWidth="1.5" strokeLinejoin="round" />
        {places.map((place, index) => {
          const won = life.some(event => event.place === place.name && event.kind === "won");
          return (
            <a key={place.name} href={`#${anchor(place.name)}`} className="place" aria-label={`${place.name}: what the papers say`}>
              <rect x={place.name === "Singapore" ? place.x - 112 : place.x - 24} y={place.y - 20} width={won ? 190 : 136} height="40" fill="transparent" />
              <circle className="place-light" style={{ "--n": lit(index) } as React.CSSProperties} cx={place.x} cy={place.y} r={won ? 24 : 17} />
              <circle cx={place.x} cy={place.y} r={won ? 13 : 7} fill={won ? "#fcd34d" : "#fffdf8"} stroke="#17241d" strokeWidth="3" />
              {/* Twice: the pale edge behind, the letters in front. Safari draws an edge over the letter before it. */}
              {[true, false].map(edge => <text
                key={String(edge)}
                x={place.name === "Singapore" ? place.x + 10 : place.x + (won ? 22 : 16)}
                y={place.name === "Singapore" ? place.y - 20 : place.y + 9}
                textAnchor={place.name === "Singapore" ? "end" : "start"}
                className="gothic"
                fontSize={won ? 36 : 30}
                fill={edge ? "#f6f1e8" : "#17241d"}
                stroke={edge ? "#f6f1e8" : undefined}
                strokeWidth={edge ? 8 : undefined}
                strokeLinejoin="round"
              >
                {/* The tour of 1949 may have been another man's. */}
                {place.name === "Singapore" ? "Singapore?" : place.name}
              </text>)}
            </a>
          );
        })}
      </svg>
      <dl className="grid content-start gap-x-10 gap-y-6 min-[900px]:grid-cols-2">
        {[...places].sort((a, b) => Number(b.name === "Kuala Lumpur") - Number(a.name === "Kuala Lumpur")).map(place => (
          <div key={place.name} id={anchor(place.name)} className={`place-entry ${place.name === "Kuala Lumpur" ? "min-[900px]:row-span-3" : ""}`} style={{ "--n": lit(places.indexOf(place)) } as React.CSSProperties}>
            <dt className="headline text-4xl"><span>{place.name}</span></dt>
            {life.filter(event => event.place === place.name).map(event => (
              <dd key={event.id} className="flex gap-4">
                <span className="gothic w-10 shrink-0 py-2 text-xl">{event.year}</span>
                <Link href={`/timeline#${event.id}`} className="block min-h-11 py-2"><span className="link">{unbroken(event.headline)}</span>{event.maybe && " (maybe him)"}</Link>
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </div>
  );
}
