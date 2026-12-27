'use strict';
// What each comparison and scenario page says that only it can say.
//
// Every /compare/ and /scenario/ page used to be one paragraph set with the two
// sides (or the cluster) slotted in, so the weekly Search Readiness sample found
// any two of them more than half identical (q1, so-horselegalguide.com-quality,
// 17 Nov 2026). A lens is one thing a reader should check, keyed to words in the
// page's own title: a page about a sale that crossed state lines gets the
// state-law check, a page about client photos gets the image-rights check.
//
// Every line here is a check to make or a record to gather, never a statement of
// what the law is or how a dispute ends: no new legal claims (risk brain R-ADV-02;
// friends brain, Horse, 7 Nov 2026: "keep their voice; no new claims").
const NOTES = require('./lens_notes');
const LENSES = [
  { id: 'state', re: /state lines|state law|choice of law|venue|jurisdiction|state-specific|state warning|state equine|south carolina|north carolina|illinois/i,
    label: 'which state’s rules apply',
    ask: 'Which state’s rules could apply?',
    check: 'List every state involved: where the horse lived, where the deal was signed, where it was delivered and where each person lives. Then check whether the paperwork names one state’s law or one place for disputes.' },
  { id: 'verbal', re: /verbal|handshake|text-message|texts|text message|without a contract|remember the deal|informal|email agreement|trusting/i,
    label: 'what can be shown apart from memory',
    ask: 'What can be shown apart from memory?',
    check: 'Collect the messages, payment records, ads and anyone who heard the conversation, and write down what each person says was agreed while it is fresh. Compare that with anything that was signed later.' },
  { id: 'condition', re: /as[- ]is|disclos|misrepresent|advertised|old injury|something is wrong/i,
    label: 'what was said about the horse’s condition',
    ask: 'What was said about the horse’s condition, and where?',
    check: 'Put the ad, the listing, the messages, any disclosure form and the vet records side by side, and mark which statements about soundness, behaviour or history are in writing and which were only said.' },
  { id: 'exam', re: /pre-purchase|exam|veterinary records|farrier/i,
    label: 'what the vet examination covered',
    ask: 'What did the vet examination cover, and who saw the results?',
    check: 'Check who ordered the exam, what it included, the date of the report, and whether the contract says what happens to the deal or the deposit if a finding comes back.' },
  { id: 'money', re: /deposit|payment|refund|unpaid|stopped paying|invoice|fees?\b|commission|vet bills|collections/i,
    label: 'what money moved and on what terms',
    ask: 'What money moved, when, and on what terms?',
    check: 'Line up every payment, invoice and receipt by date, then find the words that make each one refundable, nonrefundable, due or late.' },
  { id: 'possession', re: /possession|transport|moved the horse|risk-of-loss|risk of loss|return the horse|take the horse back|kept possession/i,
    label: 'who had the horse and when that changed',
    ask: 'Who had the horse, and when did that change?',
    check: 'Note the exact day the horse moved, who arranged the transport, and whether the paperwork says when ownership and the risk of injury or loss passed from one side to the other.' },
  { id: 'title', re: /bill of sale|transfer-of-ownership|transfer of ownership|purchase agreement|sale contract/i,
    label: 'which document transfers ownership',
    ask: 'Which document actually transfers ownership?',
    check: 'Check whether the bill of sale, the purchase agreement and any registration papers name the same horse, seller, buyer and price, and which one says ownership has passed.' },
  { id: 'authority', re: /authority|agent|friend|trainer-assisted|wrong party|private horse sale/i,
    label: 'who had the right to sign or sell',
    ask: 'Who had the right to sign or sell?',
    check: 'Identify the legal owner and everyone who acted for them, and look for anything in writing that let the trainer, agent or friend make the deal.' },
  { id: 'lien', re: /lien|for unpaid bills|default notice|collections/i,
    label: 'the notices sent before any lien or sale step',
    ask: 'What notice came before any lien or sale step?',
    check: 'Gather the boarding agreement, the unpaid invoices and every notice sent with its date, and check the state’s own lien rules before treating the horse as security for the debt.' },
  { id: 'property', re: /barn lease|facility lease|pasture lease|repairs/i,
    label: 'who looks after the property',
    ask: 'Is this a lease of the property or of a horse?',
    check: 'For a barn, facility or pasture lease, check who maintains fences, buildings and water, who approves repairs, and what happens to improvements when the lease ends.' },
  { id: 'boarding', re: /board|stable rules|facility rules|barn uses|barn is relying|barn wants|a barn\b|started a barn/i,
    label: 'what the boarding terms say about care and fees',
    ask: 'What do the boarding terms say about care, fees and rules?',
    check: 'Find the signed boarding agreement and any later rule sheets, and check what they say about feed, turnout, fees, notice periods and changes the barn may make.' },
  { id: 'trial', re: /trial|lease-to-own|lease to own|lease-to-purchase|lease to purchase/i,
    label: 'when a trial or lease turns into a purchase',
    ask: 'When does the trial or lease become a purchase?',
    check: 'Look for the end date, the purchase price, whether payments count toward it, and what happens if the horse is hurt or found unsuitable before the purchase closes.' },
  { id: 'lease', re: /\blease|lessee/i,
    label: 'what the lease allows and who pays for what',
    ask: 'What does the horse lease allow, and who pays for what?',
    check: 'Check the permitted uses, the split of routine and emergency care costs, insurance, and how either side may end the lease early.' },
  { id: 'incident', re: /injur|hurt|died|unsound|rider injury/i,
    label: 'the record of what happened',
    ask: 'What happened, and who recorded it?',
    check: 'Write a dated account of the incident, keep photos and vet or medical records, list the people present, and note who had care or control of the horse and rider at the time.' },
  { id: 'vetcare', re: /emergency|vet bills|vet authorization|consent clause|owner consent/i,
    label: 'who could approve vet care',
    ask: 'Who could approve vet care, and who is billed?',
    check: 'Check whether the agreement names who may authorise treatment, any spending limit, how the owner is to be reached, and who receives the bill.' },
  { id: 'waiver', re: /waiver|release form|release of claims|hold harmless|indemnity/i,
    label: 'what the signed waiver or release covers',
    ask: 'What exactly does the signed waiver or release cover?',
    check: 'Read who signed it, which activities and people it names, its date, and whether it was signed before the activity in question took place.' },
  { id: 'minor', re: /minor|parent/i,
    label: 'who signed for a minor',
    ask: 'Was a minor involved, and who signed for them?',
    check: 'Note the rider’s or buyer’s age, which parent or guardian signed, and whether the documents were written with a minor in mind.' },
  { id: 'statute', re: /warning sign|equine activity|equine liability|statutory|liability act/i,
    label: 'what the state’s equine activity statute asks for',
    ask: 'Does the state have an equine activity statute, and what does it ask for?',
    check: 'Check whether the state’s statute calls for posted signs or set contract wording, and whether the barn’s signs and forms use that wording.' },
  { id: 'insurance', re: /insurance|certificate|policy coverage|claim\b/i,
    label: 'what the actual policy covers',
    ask: 'What does the actual insurance policy cover?',
    check: 'Get the full policy, not only a certificate or summary, and check the named insureds, the covered activities, the exclusions and the deadline for reporting a claim.' },
  { id: 'entity', re: /\bllc\b|sole proprietor|personal liability|business money|operating agreement|business contract|without paperwork/i,
    label: 'whether the business is set up and run as its own entity',
    ask: 'Is the business set up and run as a separate business?',
    check: 'Check the formation filing, the operating agreement, separate bank accounts, and whether contracts and invoices are signed in the business’s name.' },
  { id: 'owners', re: /partner|syndicate|co-ownership|member wants out/i,
    label: 'what the owners agreed about decisions and exits',
    ask: 'What do the owners’ agreements say about decisions and exits?',
    check: 'Find the agreement among the owners and check voting, cost sharing, buy-out terms and what happens when one owner wants to leave.' },
  { id: 'brand', re: /trademark|barn name|brand dispute|copied my|apparel|business name|llc name/i,
    label: 'who used the name or design first',
    ask: 'Who used the name or design first, and where?',
    check: 'Collect dated proof of first use, any state or federal filings, screenshots of the other use, and where each name is used to sell.' },
  { id: 'image', re: /photo|image|copyright|social media|collaboration/i,
    label: 'who owns the photos and who agreed to their use',
    ask: 'Who owns the photos, and who agreed to their use?',
    check: 'Check who took each photo or video, any written release from the people shown, and whether an agreement limits where or for how long it may be used.' },
  { id: 'sponsor', re: /sponsor|ambassador|exclusivity|deliverables/i,
    label: 'what each side of the sponsorship promised',
    ask: 'What did each side of the sponsorship promise in writing?',
    check: 'List the sponsor’s payments or products and the rider’s deliverables with their dates, and check for exclusivity, termination and what happens if one side does not deliver.' },
  { id: 'training', re: /training|trainer|clinic|lesson/i,
    label: 'what the training or lesson terms cover',
    ask: 'What do the training or lesson terms cover?',
    check: 'Check the services, the fees, how fee changes are agreed, the cancellation terms and who is responsible for the horse during sessions, lessons or clinics.' },
  { id: 'demand', re: /demand letter|deadline/i,
    label: 'what is being demanded and by when',
    ask: 'What is being demanded, by whom, and by when?',
    check: 'Keep the letter or message and its envelope, note any date it names, and check whether court papers came with it, because a court deadline works differently from a date in a letter.' },
  { id: 'resolution', re: /mediat|litigation|settlement/i,
    label: 'which route to resolve it the contract allows',
    ask: 'Which way of resolving it does the contract allow?',
    check: 'Check whether the agreement asks for mediation or arbitration first, names a place for disputes, or says who pays lawyers’ fees.' },
  { id: 'fit', re: /template|custom|diy|contract review|retainer|consultation|did not understand|signed something|addendum|new contract|without a signed update/i,
    label: 'whether the document fits the real arrangement',
    ask: 'Does the document match the actual arrangement?',
    check: 'Read it line by line against what is really happening (the horse, the people, the money, the dates) and mark every clause that does not fit or that cannot be explained.' },
  { id: 'therapy', re: /therap|health information/i,
    label: 'what participant records the program keeps',
    ask: 'What participant records does the program keep?',
    check: 'List the intake forms, consents and health details collected, who can see them and how they are stored, and compare that with the program’s consent and privacy wording.' },
  { id: 'volunteers', re: /volunteer/i,
    label: 'what volunteers sign and do',
    ask: 'What do volunteers sign, and what are they asked to do?',
    check: 'Check the volunteer forms, training records and supervision, and whether the barn’s insurance and waivers name volunteers.' },
  { id: 'change', re: /remove a difficult|changed facility rules|changed ownership|changed fees/i,
    label: 'the notice the agreement requires for a change',
    ask: 'What notice does the agreement require for this change?',
    check: 'Find the term and termination clauses and the notice period, and check whether the agreement can pass to a new owner or be changed without the other side’s signature.' },
  { id: 'public', re: /posted damaging|damaging claims/i,
    label: 'what was posted and when',
    ask: 'What exactly was posted, and when?',
    check: 'Save screenshots with dates and links before anything is deleted, and keep the private record of the underlying dispute separate from the public posts.' },
  { id: 'delay', re: /ignore|too late|overreact|worst case|do nothing|screwed|exposed|mess up|risky|got worse|goes away/i,
    label: 'what has changed since the problem started',
    ask: 'What has changed since the problem started?',
    check: 'Write down the timeline so far, any deadline that may already be running, and what each side has said or done since. Waiting can change the options, so date everything.' },
  // Broader checks, after the specific ones: they fill a page that matched one.
  { id: 'exit', re: /refund|return|back out|cancel|take the horse back|changing their mind|wants out|ended early|termination/i,
    label: 'how either side may leave the deal',
    ask: 'What does the agreement say about ending or undoing the deal?',
    check: 'Look for return, refund, cancellation and termination wording, any notice period, and any fee or forfeit tied to leaving early.' },
  { id: 'clause', re: /clause/i,
    label: 'the exact wording of each clause',
    ask: 'What does each clause actually say?',
    check: 'Quote the clause word for word, note where it sits in the document, and check whether another clause changes or limits it.' },
  { id: 'court', re: /lawsuit|sued|litigation|threatened/i,
    label: 'whether anything has been filed or only threatened',
    ask: 'Has anything been filed, or only threatened?',
    check: 'Check whether court papers have actually been served, and keep a dated record of every threat, letter and reply.' },
  { id: 'risk', re: /liabilit|responsib|who pays|worried/i,
    label: 'who carries the risk if something goes wrong',
    ask: 'Who carries the risk if something goes wrong?',
    check: 'Check which person or business the documents name for care, supervision and payment, and whether insurance or a waiver shifts any of that.' },
  { id: 'sale', re: /\bsale\b|\bsold\b|bought|buyer|seller|purchase|horse deal/i,
    label: 'the agreed terms of the sale',
    ask: 'What were the agreed terms of the sale?',
    check: 'Write down the price, the payment schedule, the delivery date and any conditions, and mark which of them appear in a signed document.' },
  { id: 'records', re: /document|gather|preserve|organi[sz]ed|records|prepared|prioritized/i,
    label: 'which records to keep and how',
    ask: 'Which records should be kept, and how?',
    check: 'Keep originals and screenshots with their dates, store copies in one place, and do not edit or delete anything connected to the matter.' },
  { id: 'signed', re: /contract|agreement|paperwork|signed|form\b/i,
    label: 'what was actually signed',
    ask: 'What, if anything, was actually signed?',
    check: 'List every signed page and who signed it, then list the promises that were never written down.' },
];

// The cluster lens is the fallback for a title no word lens matches, and the
// tie-breaker that keeps two pages on the same two words apart.
const CLUSTER_LENS = {
  'horse-sale-and-purchase': { label: 'what the sale paperwork says', ask: 'What does the sale paperwork say?', check: 'Gather the ad, the purchase agreement or bill of sale, the payment record and the vet records, and note the date each one was made.' },
  'horse-lease-and-trial': { label: 'what the lease or trial terms say', ask: 'What do the lease or trial terms say?', check: 'Gather the signed lease or trial agreement and the messages about use, care and costs, and note when the horse moved.' },
  'boarding-training-and-barn-operations': { label: 'what the barn’s own records show', ask: 'What do the barn’s own records show?', check: 'Gather the boarding or training agreement, the invoices, the care logs and the barn rules that were in force at the time.' },
  'liability-waivers-insurance': { label: 'which forms and policies were in place', ask: 'Which forms and policies were in place?', check: 'Gather the signed forms, the posted signs and the insurance policy, and note which version was in force on the day in question.' },
  'equine-business-formation': { label: 'how the business is organised on paper', ask: 'How is the business organised on paper?', check: 'Gather the formation documents, the owners’ agreements and the bank records that show how money moves through the business.' },
  'intellectual-property-and-brand': { label: 'what was created, used or filed and when', ask: 'What was created, used or filed, and when?', check: 'Gather dated examples of the name, logo, photos or designs in use, and any filings or written permissions.' },
  'demand-letters-and-disputes': { label: 'the written record of the dispute', ask: 'What does the written record of the dispute show?', check: 'Gather every letter, message and agreement in date order, and keep each in its original form.' },
  'therapeutic-riding-and-hipaa': { label: 'what the program’s forms and records say', ask: 'What do the program’s forms and records say?', check: 'Gather the intake, consent and incident forms, and note who completed each one and when.' },
  'real-property-and-leases': { label: 'what the property lease says', ask: 'What does the property lease say?', check: 'Gather the lease, any later amendments and the messages about repairs, use and rent.' },
  'state-specific': { label: 'which state’s rules apply', ask: 'Which state’s rules could apply?', check: 'Note every state connected to the horse, the people and the paperwork, then read the documents for any choice of state or place for disputes.' },
  'emotional-am-i-screwed': { label: 'what has actually happened so far', ask: 'What has actually happened so far?', check: 'Write a short dated timeline and gather every document and message before deciding how worried to be.' },
};
const DEFAULT_LENS = { label: 'what the documents say', ask: 'What do the documents say?', check: 'Gather the agreement, the messages and the payment record, and put them in date order.' };

const MAX_LENSES = 4;

// Each lens carries its notes; a lens without them stops the build.
function withNotes(lens, id) {
  if (!NOTES[id]) throw new Error(`lens ${id} has no notes in lens_notes.js`);
  return Object.assign(lens, NOTES[id]);
}
LENSES.forEach((l) => withNotes(l, l.id));
Object.entries(CLUSTER_LENS).forEach(([cluster, l]) => withNotes(l, `cluster:${cluster}`));
withNotes(DEFAULT_LENS, 'cluster:');

function lensesFor(page) {
  const text = [page.title, page.slug].filter(Boolean).join(' ').replace(/[-/]+/g, ' ');
  const found = LENSES.filter((l) => l.re.test(text));
  const cluster = { id: `cluster:${page.cluster || ''}`, ...(CLUSTER_LENS[page.cluster] || DEFAULT_LENS) };
  const picked = found.slice(0, MAX_LENSES);
  if (picked.length < 2 && !picked.some((l) => l.label === cluster.label)) picked.push(cluster);
  return picked;
}

function joinLabels(labels) {
  if (labels.length <= 1) return labels.join('');
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
}

// The 40-60 word "X is ..." paragraph directly under a page's H1, from the
// subjects of the page's own lenses (Search Readiness b4). Sentences are added
// only while the whole stays within 60 words; the second subject goes in last.
function definitionFor(lenses, scope) {
  const words = (t) => t.split(/\s+/).filter(Boolean).length;
  const [first, second] = lenses.map((l) => l.about);
  const parts = [first, ...scope];
  if (second && second !== first && words([...parts, second].join(' ')) <= 60) parts.splice(1, 0, second);
  return parts.filter((_, i) => words(parts.slice(0, i + 1).join(' ')) <= 60).join(' ');
}

module.exports = { LENSES, CLUSTER_LENS, DEFAULT_LENS, lensesFor, joinLabels, definitionFor, MAX_LENSES };
