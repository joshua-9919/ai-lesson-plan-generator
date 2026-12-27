// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // toolStart: "Start",
  // toolErrorTooLarge: "This file is over {limit}. Trim it or pick a smaller one.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}

export const worksheet = {
 topics:{multiply:'Multiplication',divide:'Division',place:'Place value: addition and subtraction',add:'Adding and subtracting fractions',same:'Compare like numerators',line:'Compare fractions on a number line'} as Record<string,string>,
 goals:{multiply:'Multiply whole numbers by breaking one factor into smaller parts.',divide:'Divide into equal groups and check by multiplying.',place:'Add or subtract whole numbers by matching place values.',add:'Use equivalent fractions to add or subtract in equal-sized parts.',same:'Compare fractions with the same numerator by reasoning about piece size.',line:'Place fractions on a shared number line and compare their positions.'} as Record<string,string>,
 materials:{paper:'Paper and pencil',board:'Whiteboards and markers',counters:'Counters and paper',none:'No supplies'} as Record<string,string>,
 group:{class:'Whole class',small:'Small group',solo:'Independent'} as Record<string,string>,
 mode:{lesson:'Lesson Plan',sub:'Emergency Sub Plan'} as Record<string,string>,
 level:{support:'Support',standard:'On grade level',challenge:'Challenge'} as Record<string,string>,
 stages:['Warm-up','Model','Practice','Exit ticket'],
 parts:['Student practice','Exit ticket','Homework'],
 cues:['Opening prompt','Teacher prompt','Misconception to check'],
 grade:'Grade',min:'min',version:'Version',teacher:'Teacher',student:'Student',key:'Answer key',teacherNotes:'Teaching notes',
 launch:'Read the goal aloud. Invite a prediction about P1 without solving it.',model:'Model a strategy on a similar problem, then ask students to try P1.',
 practice:'Complete P1-P6. Ask for a second strategy on P2. Set H1-H4 for homework.',exit:'Collect E1 and E2 separately. Sort explanations into ready or revisit.',
 solo:'Have students work independently through P1-P6. Leave H1-H4 for home.',
 early:'Early finishers: create another problem like P3 and explain how to check it.',
 sub:'Substitute instructions',feedback:'Feedback for the teacher',return:'What did students find difficult? Which problem should we revisit?',
 collect:'No devices needed. Hand out practice first. Save the exit ticket until the last block. Return both to the teacher.',
 compare:'Replace each ? with <, > or =. Show how you decided.',solve:'Solve each problem. Show your reasoning.', review:'Teacher review required before classroom use.',
 oral:'Read problems aloud. Have students explain their thinking verbally.',
 independent:'Work on your own. Explain one strategy when you finish.',
} as const;
export const editorText={
 review:'Review the teaching notes and student pages before printing. Leave out identifying details.',
 changed:'Questions changed. Review the related teaching notes again.',
 invalid:'Export paused. Correct the marked fields or restore a checked version.',
 min:'min',print:'Print',pdf:'PDF',loading:'Preparing PDF…',failed:'Could not prepare this copy. Check the connection and your edits, then try again.',
 ready:'PDF prepared. If your browser blocked the download, try again.',printed:'Use the print controls in the PDF viewer.',
 confirm:'I saved the file',usable:'I checked it. Ready to print',week:'I’d use a weekly pack',thanks:'Thank you.',
 saved:'Saved on this browser only. Clearing site data removes drafts.',
 restore:'Restore checked version',undo:'Undo last change', levels:['Support','On grade level','Challenge'],difficulty:'Difficulty',replace:'Replace questions',
 errors:{syntax:'Use two numbers and the topic’s operator, as in the other questions.',denominator:'Use a nonzero denominator or divisor.',numerators:'Keep the two numerators equal.',negative:'Use the larger value first.',remainder:'Use numbers that divide evenly.',missing:'Restore a complete set of questions.',timing:'Each step needs whole minutes and the sum must match the duration.',empty:'Fill in each teaching note.'} as Record<string,string>,
 key:'Teacher key',stage:'Timed plan', time:'Minutes for',answer:'Answer',sample:'Sample',feedback:'Send feedback',
};

export const packControls=[
 {
  "id": "mode",
  "kind": "select",
  "label": "Lesson mode",
  "required": true,
  "options": [
   {
    "value": "lesson",
    "label": "Lesson Plan"
   },
   {
    "value": "sub",
    "label": "Emergency Sub Plan"
   }
  ]
 },
 {
  "id": "grade",
  "kind": "select",
  "label": "Grade",
  "required": true,
  "options": [
   {
    "value": "3",
    "label": "3"
   },
   {
    "value": "4",
    "label": "4"
   },
   {
    "value": "5",
    "label": "5"
   }
  ]
 },
 {
  "id": "topic",
  "kind": "select",
  "label": "Math topic",
  "required": true,
  "options": [
   {
    "value": "multiply",
    "label": "Multiplication"
   },
   {
    "value": "divide",
    "label": "Division"
   },
   {
    "value": "place",
    "label": "Place value: addition and subtraction"
   },
   {
    "value": "add",
    "label": "Adding and subtracting fractions"
   },
   {
    "value": "same",
    "label": "Compare like numerators"
   },
   {
    "value": "line",
    "label": "Compare fractions on a number line"
   }
  ]
 },
 {
  "id": "minutes",
  "kind": "number",
  "label": "Minutes",
  "required": true
 },
 {
  "id": "level",
  "kind": "select",
  "label": "Student level",
  "required": true,
  "options": [
   {
    "value": "support",
    "label": "Support"
   },
   {
    "value": "standard",
    "label": "On grade level"
   },
   {
    "value": "challenge",
    "label": "Challenge"
   }
  ]
 },
 {
  "id": "materials",
  "kind": "select",
  "label": "Materials",
  "required": true,
  "options": [
   {
    "value": "paper",
    "label": "Paper and pencil"
   },
   {
    "value": "board",
    "label": "Whiteboards and markers"
   },
   {
    "value": "counters",
    "label": "Counters and paper"
   },
   {
    "value": "none",
    "label": "No supplies"
   }
  ]
 },
 {
  "id": "group",
  "kind": "select",
  "label": "Grouping",
  "required": true,
  "options": [
   {
    "value": "class",
    "label": "Whole class"
   },
   {
    "value": "small",
    "label": "Small group"
   },
   {
    "value": "solo",
    "label": "Independent"
   }
  ]
 }
] as const;
export const plannerText={title:'Math teaching pack',more:'More options',less:'Fewer options',try:'Try an Example',return:'Restore my settings and pack',working:'Generating your pack…',missing:'Enter 15 to 120 minutes',generate:'Generate Free Teaching Pack',stop:'Cancel generation',hint:'3 free packs daily. First run downloads 1.4 GB for local AI. No student details.',stages:{start:'Starting the local writer',download:'Downloading the teaching model',cache:'Reading your cached model',loading:'Preparing the model',writing:'Writing teacher prompts'},requests:['Give a useful prompt to elicit student reasoning.','Identify a likely misconception to check.','Give an activity that helps students explain their thinking.'],errors:{minutes:'Use a whole number from 15 to 120.',limit:'You’ve made three packs today. Keep editing or downloading your pack, or generate again tomorrow.',load:'The local writer could not load. Check your connection and available memory, then retry.',compose:'We couldn’t verify a complete pack. Try generating again. No use was counted.',storage:'Browser storage is unavailable. Download your files before closing the page.',cancel:'Generation stopped. Your settings are saved. Try again.'}};
export const chromeText={skip:'Skip to main content',brand:'AI Lesson Plan Generator',menu:'Menu',credit:'Made with ShipSite.ai'};
export const support={idle:'',email:'Reply email',message:'Message',warning:'Leave out student names, IDs and lesson drafts.',pending:'Sending…',sent:'Message saved for the site owner.',failed:'We could not confirm delivery. Check your connection and try again.',limit:'Too many attempts. Try again in ten minutes.',invalid:'Check your email and enter a message before sending.',planner:'Open the math lesson planner',clear:'To remove local drafts, download your PDFs first, then clear site data in your browser settings.',privacy:'Read the Privacy Policy',sections:'On this page',contact:'Contact the site owner'};
export const sampleText={min:'min',lesson:'Lesson plan',questions:'Student practice',key:'Teacher key',input:'Grade 5, adding unlike fractions, 45 minutes',templates:'Start with a template',fraction:'Grade 5 fraction lesson',multiply:'Grade 4 multiplication sub plan',faq:'Frequently asked questions',steps:['Warm up','Model equal parts','Practice','Exit ticket']};
