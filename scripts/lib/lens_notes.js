'use strict';
// The longer half of each lens in topic_lenses.js, keyed by lens id:
//   about   – what the subject is, for the definition under the H1
//   more    – the rest of the FAQ answer, so it runs 40 to 60 words
//   records – [record to gather, what to look for in it]
// Same rule as the lenses: describe the thing, or name a check to make and a
// record to gather. Never say what the law is or how a dispute ends.
module.exports = {
  state: {
    about: 'A choice of state question is about which state’s rules are read against a horse arrangement.',
    more: 'Write each state beside the date of the step. If the documents name none, take that open question to a lawyer licensed there.',
    records: [['Signed documents', 'Any named state, court or place for disputes.'], ['Addresses and delivery records', 'Where the horse and each person were at each step.']] },
  verbal: {
    about: 'A verbal horse agreement is a deal spoken or messaged between people rather than set out in one signed document.',
    more: 'Keep each item in its original form with its date. Note which points everyone repeats the same way and which points only one side remembers.',
    records: [['Text and email threads', 'Price, dates and promises in each person’s own words.'], ['Payment records', 'Who paid whom, when, and any note attached.']] },
  condition: {
    about: 'A horse condition disclosure is what one side told the other about soundness, health, behaviour or history.',
    more: 'Note who made each statement, when, and whether money had changed hands. Keep the original ad or listing.',
    records: [['Ad or sale listing', 'The exact words used about the horse, with the date.'], ['Vet and farrier records', 'Dated findings from before and after the handover.']] },
  exam: {
    about: 'A pre-purchase exam is a veterinary look at a horse before a sale, recorded in a dated report.',
    more: 'Ask for the full report and any images. Note what the vet was asked to check and when each side saw the findings.',
    records: [['Examination report', 'Date, scope, findings and who ordered it.'], ['Messages after the report', 'What each side said about any finding.']] },
  money: {
    about: 'A horse payment record shows what money was asked for and paid, when, and what it was said to be for.',
    more: 'Make one dated list with the amount, the method and the stated purpose of each payment. Mark any sum that one side calls a deposit and the other calls a payment.',
    records: [['Invoices and receipts', 'Amounts, due dates and descriptions.'], ['Bank or app records', 'The date money actually moved and any memo.']] },
  possession: {
    about: 'Possession of a horse means who physically has and looks after it, which can differ from who owns it.',
    more: 'Record who handled feeding and care on each side of that date. Keep transport receipts, loading photos and the messages arranging the move.',
    records: [['Transport receipt', 'Pickup and delivery dates and who booked it.'], ['Handover photos or notes', 'The horse’s condition when it moved.']] },
  title: {
    about: 'A horse bill of sale is a written record naming the seller, the buyer, the horse and the price of a sale.',
    more: 'Compare the registered name, markings and numbers across every paper. Note any blank, missing signature or date that differs, and keep the originals together with the payment record.',
    records: [['Bill of sale', 'Names, horse identity, price, date and signatures.'], ['Registration papers', 'Whose name is recorded and whether a transfer was filed.']] },
  authority: {
    about: 'Authority to sell or sign means permission from a horse’s owner for another person to act for them.',
    more: 'Note what each person said about their role, and who received the money. Keep any message in which the owner approved, limited or questioned what the other person was doing.',
    records: [['Ownership papers', 'Who is named as the horse’s owner.'], ['Agent or trainer terms', 'What the person was allowed to agree to, and any commission.']] },
  lien: {
    about: 'A boarding lien is a claim a barn may raise against a horse when board or care bills are unpaid.',
    more: 'List each notice by date, method and recipient. Have a lawyer read the file before holding, moving or selling the horse.',
    records: [['Unpaid invoices', 'Dates, amounts and what each charge covers.'], ['Notices and delivery proof', 'What was sent, when and to whom.']] },
  property: {
    about: 'A barn or pasture lease is an agreement to use land or buildings for horses, separate from any lease of a horse.',
    more: 'Walk the property and photograph its condition with dates. Keep a list of each repair request, who was told, what was paid and whether approval was given in writing.',
    records: [['Property lease', 'Term, rent, repair duties and permitted use.'], ['Repair requests and photos', 'What was reported, when and what followed.']] },
  boarding: {
    about: 'A horse boarding agreement is the set of terms under which a barn keeps and cares for someone else’s horse.',
    more: 'Note which version of the rules the owner was given and when. Keep invoices, care logs and messages about changes, so the written terms can be compared with what the barn actually did.',
    records: [['Boarding agreement and rules', 'Services, fees, notice period and care duties.'], ['Care logs and invoices', 'What was provided and billed, by date.']] },
  trial: {
    about: 'A horse trial or lease-to-own arrangement lets someone use a horse for a period before any purchase is completed.',
    more: 'Put the dates in a calendar, note who pays care and insurance in the meantime, and record what each side must do to accept or decline the purchase.',
    records: [['Trial or lease terms', 'End date, price, credits and return steps.'], ['Condition record at the start', 'Photos and vet notes to compare later.']] },
  lease: {
    about: 'A horse lease is an agreement that lets a rider use a horse for a term while the owner keeps ownership.',
    more: 'Note the start and end dates, who may ride, where the horse is kept and what notice is required. List any change agreed by message after the lease was signed.',
    records: [['Signed horse lease', 'Uses, cost split, insurance and ending terms.'], ['Vet, farrier and board bills', 'Who was billed and who paid.']] },
  incident: {
    about: 'A horse incident record is the dated account of an injury, illness or loss involving a horse or rider.',
    more: 'Write it the same day in plain observed facts. Ask witnesses for their own notes and check any insurer reporting deadline.',
    records: [['Incident note and photos', 'Time, place, people and what was seen.'], ['Vet or medical records', 'Dated findings and treatment given.']] },
  vetcare: {
    about: 'A vet care authorization says who may approve treatment for a horse and who receives the bill.',
    more: 'Note when the owner was called, what was approved and by whom. Keep the clinic’s estimate and final bill, and any message that set or changed a spending limit.',
    records: [['Care authorization form', 'Named decision makers, limits and contacts.'], ['Call log and vet invoice', 'Who was reached, what was approved, what was charged.']] },
  waiver: {
    about: 'A liability waiver or release is a signed form about the risks of a horse activity and claims arising from it.',
    more: 'Find the signed copy, not a blank one, and note the form’s version. Compare the activity, place and people it names with what actually took place on the day in question.',
    records: [['Signed waiver or release', 'Signer, date, activities and people named.'], ['Sign-in and lesson records', 'Who did what, where and when.']] },
  minor: {
    about: 'A minor in a horse activity is a rider or buyer under the age of majority, for whom an adult may sign.',
    more: 'Record the date of birth, the signer’s relationship to the child and what the adult was told before signing. Check whether any later activity used a newer form.',
    records: [['Signed forms', 'Who signed, in what role and on what date.'], ['Participant record', 'Age, contacts and activities joined.']] },
  statute: {
    about: 'An equine activity statute is a state law about the risks of horse activities and responsibility for them.',
    more: 'Read the current official text for the state, photograph every posted sign with its location and date, and compare the wording in contracts word for word.',
    records: [['Current statute text', 'Required sign or contract wording and the activities covered.'], ['Sign photos and contracts', 'What was posted and printed, and when.']] },
  insurance: {
    about: 'A horse insurance policy is the contract with an insurer that sets who and what is covered.',
    more: 'Note the policy period and every endorsement. Record the date the insurer was told, keep its replies, and do not rely on a verbal summary of what is covered.',
    records: [['Full policy and endorsements', 'Insureds, activities, exclusions and dates.'], ['Claim letters and notices', 'When the insurer was told and what it answered.']] },
  entity: {
    about: 'A horse business entity, such as an LLC, is a business set up on paper as separate from its owners.',
    more: 'List which name is on the lease, the boarding agreements, the insurance policy and the bank account. Mark every place where an owner signed or paid personally.',
    records: [['Formation filing and operating agreement', 'Owners, roles and signing authority.'], ['Bank and invoice records', 'Whether business and personal money are kept apart.']] },
  owners: {
    about: 'Shared horse ownership is an arrangement where two or more people hold a horse or horse business together.',
    more: 'Note each owner’s share and payments to date, who has been making decisions, and any vote or message about leaving. Keep the accounts that show money in and out.',
    records: [['Ownership or syndicate agreement', 'Shares, votes, costs and exit steps.'], ['Shared accounts', 'Contributions, income and bills by owner.']] },
  brand: {
    about: 'A horse business name or logo is the mark customers use to recognize a barn, product or service.',
    more: 'Keep the earliest dated examples of your own use, such as signs, invoices and posts. Save the other use with its date and address, and note any customer who was confused.',
    records: [['Dated examples of use', 'The first appearance of the name or design.'], ['Filings and registrations', 'Owner, date and what each one covers.']] },
  image: {
    about: 'A horse photo or video release is written permission about how images of a horse or person may be used.',
    more: 'Keep the original files with their dates and the messages about sharing them. Note where each image has appeared, who posted it and whether anyone asked for it to come down.',
    records: [['Written releases', 'Who agreed, to which uses and for how long.'], ['Original files and posts', 'Who made them, when and where they appeared.']] },
  sponsor: {
    about: 'An equestrian sponsorship is an arrangement in which a sponsor gives money or goods for promotion by a rider or event.',
    more: 'Mark each item as delivered, late or missing, with proof. Keep posts, photos, shipping records and messages that changed a date, a product or the scope of the promotion.',
    records: [['Sponsorship terms', 'Payments, deliverables, dates and exclusivity.'], ['Proof of delivery', 'Posts, appearances, shipments and receipts.']] },
  training: {
    about: 'A horse training or lesson agreement sets out the services a trainer provides and the fees for them.',
    more: 'Compare the written terms with invoices and the actual schedule. Note any fee or service change, how it was announced and whether the other side answered in writing.',
    records: [['Training or lesson terms', 'Services, fees, changes and cancellation.'], ['Schedule and invoices', 'What was delivered and billed, by date.']] },
  demand: {
    about: 'A demand letter is a written request that someone pay, act or stop, often with a date for a reply.',
    more: 'Record the day it arrived and how. Delete nothing, gather the documents it mentions and have it read promptly.',
    records: [['Letter and envelope', 'Sender, date received, requests and dates named.'], ['Documents it refers to', 'What they actually say beside what is claimed.']] },
  resolution: {
    about: 'Mediation, arbitration and a lawsuit are different routes for settling a dispute about a horse.',
    more: 'Find the dispute clause and copy its exact wording. Note any step that must come first, any notice to send and any date, and keep a record of every offer made.',
    records: [['Dispute clause', 'Required route, place, notice and fees.'], ['Offers and replies', 'What was proposed, when and by whom.']] },
  fit: {
    about: 'A horse contract template is a general form that may or may not match a particular arrangement.',
    more: 'List what the form leaves blank, what nobody intends to do and what was agreed but never written into it.',
    records: [['The document itself', 'Blanks, wrong names and clauses that do not apply.'], ['Notes of the real deal', 'Terms agreed that are missing from the form.']] },
  therapy: {
    about: 'Therapeutic riding and equine-assisted programs are services that bring participants and horses together with trained staff.',
    more: 'Note who collects each form, who can open it and how long it is kept. Compare the program’s written consent wording with what staff and volunteers actually do.',
    records: [['Intake and consent forms', 'What is collected, agreed and shared.'], ['Access and storage notes', 'Who can see records and where they are kept.']] },
  volunteers: {
    about: 'A barn volunteer is someone who helps with horses or programs without being paid as staff.',
    more: 'List each volunteer’s tasks, training date and supervisor. Check which forms they signed, their age, and whether the insurance policy mentions volunteers by that word or another.',
    records: [['Volunteer forms', 'What each person signed and when.'], ['Training and shift logs', 'Tasks, supervision and dates.']] },
  change: {
    about: 'A change to a horse agreement is a new fee, rule, owner or ending that differs from the original terms.',
    more: 'Note when the change was announced, how, and when it takes effect. Keep the old and new wording side by side, with any reply that accepted or objected to it.',
    records: [['Original agreement', 'Change, notice, ending and transfer clauses.'], ['Change notice and replies', 'Date, method, wording and responses.']] },
  public: {
    about: 'A public post about a horse dispute is a statement others can read that concerns a person or business.',
    more: 'Capture the full page with the account name and time, including comments and shares. Do not reply in public while gathering; note who saw it and any effect on bookings.',
    records: [['Screenshots and links', 'Wording, account, date and reach.'], ['Private dispute record', 'What actually happened, kept separately.']] },
  delay: {
    about: 'A delayed horse dispute is a problem that has been left while facts, records and positions may have changed.',
    more: 'Note what evidence is still available and what may be lost, such as messages, footage or witnesses. Save it now and ask a lawyer which dates matter for your state.',
    records: [['Timeline', 'Each event, message and reply with its date.'], ['Surviving evidence', 'What still exists and who holds it.']] },
  exit: {
    about: 'Ending a horse deal early means returning, refunding, cancelling or terminating what was agreed.',
    more: 'Note the date either side first raised ending it, what was offered in return and where the horse is now. Keep care going while the question is open.',
    records: [['Ending clauses', 'Notice, refunds, return steps and fees.'], ['Requests and replies', 'Who asked to end it, when and how.']] },
  clause: {
    about: 'A contract clause is one numbered or titled part of a written agreement that deals with a single point.',
    more: 'Then read the definitions it relies on and any addendum. Write in your own words what you think it means and mark where the other side reads it differently.',
    records: [['Full agreement and addenda', 'The clause, its definitions and cross references.'], ['Messages about the clause', 'What each side said it meant before the dispute.']] },
  court: {
    about: 'A lawsuit is a case filed with a court, which is different from a threat or a letter saying one may come.',
    more: 'If papers arrive, record the day and method of delivery and take them to a lawyer at once, because court dates can be short. Tell any insurer as its policy asks.',
    records: [['Court papers, if any', 'Court, case number, delivery date and dates to answer.'], ['Threats and letters', 'Who said what and when.']] },
  risk: {
    about: 'Responsibility for a horse risk is the question of who answers for care, injury, damage or cost.',
    more: 'List each person’s role on the day: owner, rider, trainer, barn and business. Set beside it what each signed and which insurance policy names them.',
    records: [['Agreements and waivers', 'Who is named for care, supervision and costs.'], ['Insurance policies', 'Who is insured and for which activities.']] },
  sale: {
    about: 'A horse sale is the transfer of a horse from a seller to a buyer for an agreed price and terms.',
    more: 'Note anything promised about training, health or return that is not written. Keep the ad, the messages, the receipt and the registration papers together with the date of each.',
    records: [['Sale agreement or bill of sale', 'Price, terms, date and signatures.'], ['Ad and messages', 'Promises and conditions said before the sale.']] },
  records: {
    about: 'A horse dispute file is the organised set of documents, messages and photos that show what happened.',
    more: 'Name each file by date and subject and keep a short index. Ask barns, vets and transporters for copies early, and note who has been asked and what arrived.',
    records: [['Index of documents', 'What exists, its date and where it is stored.'], ['Third-party records', 'Vet, barn and transport copies requested.']] },
  signed: {
    about: 'A horse contract is the agreement between people about a horse, service or barn, often written and signed.',
    more: 'Keep the complete signed copy with every attachment. Note the date each person signed, anything crossed out or added by hand and whether a later message changed a term.',
    records: [['Signed agreement', 'Parties, terms, dates and every page.'], ['Later changes', 'Messages or addenda that altered a term.']] },
  'cluster:horse-sale-and-purchase': {
    about: 'Sale paperwork is the set of ads, agreements, receipts and vet records that document a horse sale.',
    more: 'Lay them in date order and mark where two of them disagree about the horse, the price or a promise. Note what one would expect to see that is missing.',
    records: [['Ad, agreement and receipt', 'Horse identity, price and promises.'], ['Vet records', 'Findings and their dates.']] },
  'cluster:horse-lease-and-trial': {
    about: 'Lease or trial terms are the conditions under which someone uses a horse they do not own.',
    more: 'Note who has the horse today, who is paying each bill and what date ends the arrangement. Record anything agreed by message that the signed terms do not mention.',
    records: [['Lease or trial agreement', 'Use, care, costs and end date.'], ['Messages about the horse', 'Changes and concerns, by date.']] },
  'cluster:boarding-training-and-barn-operations': {
    about: 'Barn records are the agreements, invoices, logs and rules that show how a horse was boarded or trained.',
    more: 'Sort them by date and note gaps, such as a missing signature or an undated rule sheet. Keep feed, turnout and medication notes beside the invoices they support.',
    records: [['Boarding or training agreement', 'Services, fees and notice.'], ['Care logs and barn rules', 'What applied and what was done.']] },
  'cluster:liability-waivers-insurance': {
    about: 'Barn risk paperwork is the signed forms, posted signs and insurance policies connected to a horse activity.',
    more: 'Keep the version in force on the date in question even if it has since been replaced. Note who kept each form and whether any participant has none on file.',
    records: [['Signed forms and sign photos', 'Version, date and signer.'], ['Insurance policy', 'Period, insureds and exclusions.']] },
  'cluster:equine-business-formation': {
    about: 'Equine business paperwork is the filings, agreements and accounts that show how a horse business is organised.',
    more: 'Check that names match across them and that someone with authority signed each one. Note what the business does today that the paperwork was never updated to cover.',
    records: [['Formation documents', 'Owners, purpose and authority.'], ['Bank records', 'How money moves through the business.']] },
  'cluster:intellectual-property-and-brand': {
    about: 'Brand records are dated examples, filings and permissions for a name, logo, photo or design.',
    more: 'Keep originals with their creation details where you can. Note who made each item, who paid for it and what was agreed in writing about using it later.',
    records: [['Dated examples', 'First use and where it appeared.'], ['Written permissions', 'Who allowed which use.']] },
  'cluster:demand-letters-and-disputes': {
    about: 'A dispute record is every letter, message and agreement connected to a disagreement, kept in date order.',
    more: 'Add a one line note to each item saying why it matters. Separate what you saw yourself from what someone told you, and keep private notes apart from anything sent.',
    records: [['Letters and messages', 'Sender, date and request.'], ['Agreements', 'Terms the dispute turns on.']] },
  'cluster:therapeutic-riding-and-hipaa': {
    about: 'Program records are the intake, consent and incident forms an equine-assisted program keeps about participants.',
    more: 'Note where each form is stored, who may read it and when it was last reviewed. List any participant whose consent or contact details are missing or out of date.',
    records: [['Intake and consent forms', 'Completion, date and signer.'], ['Incident forms', 'What happened and who recorded it.']] },
  'cluster:real-property-and-leases': {
    about: 'A property lease for horse use is the agreement covering land, barns or pasture and what may be done there.',
    more: 'Compare it with how the property is used now. Note boundaries, shared areas, utilities and any improvement made or planned, with the written approval for each.',
    records: [['Lease and amendments', 'Use, rent, repairs and term.'], ['Messages and photos', 'Condition and requests over time.']] },
  'cluster:state-specific': {
    about: 'A state-specific horse question is one where the answer is read against the rules of a particular state.',
    more: 'Say where the horse is kept, where each person lives and where any activity happens. Check current official sources for that state and ask a lawyer licensed there.',
    records: [['Contracts and forms', 'Named state and dispute location.'], ['Location records', 'Where the horse and activity were.']] },
  'cluster:emotional-am-i-screwed': {
    about: 'A horse dispute worry is the stage where something feels wrong but the facts have not yet been sorted.',
    more: 'Separate what happened from what you fear might happen. Note any date someone else has set, what has already been said in writing and what you still do not know.',
    records: [['Short timeline', 'Events in order with dates.'], ['All messages and documents', 'What is actually in writing.']] },
  'cluster:': {
    about: 'A horse agreement record is the set of documents, messages and payments that show what people arranged.',
    more: 'Note who sent or signed each one and on what date. Mark the points they agree on, the points that conflict and anything nobody wrote down.',
    records: [['Agreement and messages', 'Terms and dates.'], ['Payment record', 'Amounts and purpose.']] },
};
