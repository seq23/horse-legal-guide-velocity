'use strict';
/** New writing for four state pages, from the state's own equine-activity statute.
 * Inert until the owners approve `state-statutes-2026w52` in /admin/.
 * Statute text read 24 Dec 2026 at the source links below. Illinois is not here:
 * its legislature's site refused automated reading, so nothing was written for it. */
const CHANGE = 'state-statutes-2026w52';
const NC = 'https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_99E/';
const SC = 'https://www.scstatehouse.gov/code/t47c009.php';

const intents = [
  {
    id: 'nc-warning-signs', change: CHANGE, match: /^do i need warning signs in north carolina\?$/i,
    lead: 'A North Carolina equine warning sign is a posted notice that state law requires of every equine professional and every equine activity sponsor. It states that they are not liable for a participant’s injury or death resulting exclusively from the inherent risks of equine activities, and it cites Chapter 99E of the General Statutes.',
    heading: 'Who has to post the sign, and where?',
    paragraphs: [
      'G.S. 99E-3 requires every equine professional and every equine activity sponsor to post and maintain the signs in a clearly visible location on or near the stables, corrals or arenas where they conduct equine activities. The letters are black and at least three quarters of an inch high.',
      'G.S. 99E-1 defines an equine professional as a person engaged for compensation in work such as instructing a participant, renting an equine, equipment or tack, treating an equine, or trimming hooves and placing shoes. A sponsor includes a group or business that organizes an equine activity or provides the facilities, whether for profit or not.',
      'The same notice must also appear in clearly readable print in every written contract a professional or sponsor enters into to provide professional services, instruction, or the rental of equipment, tack or an equine. That applies whether or not the activity takes place at their own location.'
    ],
    rows: [['Sign location', 'On or near each stable, corral or arena where activities are conducted.'], ['Lettering', 'Black, at least three quarters of one inch high.'], ['Wording', 'The notice set out in G.S. 99E-3(b), copied from the statute.'], ['Written contracts', 'The same notice in clearly readable print.']],
    question: 'What happens if the warning is missing?',
    answer: 'G.S. 99E-3(c) says that failure to comply with the warning sign and notice requirements prevents an equine activity sponsor or equine professional from invoking the immunity this Part provides. Posting the sign does not remove the exceptions listed in G.S. 99E-2.',
    source: NC + 'GS_99E-3.html', sourceLabel: 'N.C. Gen. Stat. 99E-3, warning required'
  },
  {
    id: 'nc-liability-law', change: CHANGE, match: /^what does north carolina equine liability law cover\?$/i,
    lead: 'North Carolina’s equine activity liability law is Chapter 99E of the General Statutes. It says an equine activity sponsor, equine professional or other person engaged in an equine activity is not liable for a participant’s injury or death resulting from the inherent risks of equine activities, subject to stated exceptions and a warning requirement.',
    heading: 'Which risks does the law treat as inherent?',
    paragraphs: [
      'G.S. 99E-1 describes inherent risks as dangers or conditions that are an integral part of equine activities, including the possibility of an equine behaving in ways that injure people on or around it and the unpredictability of its reaction to sounds, sudden movement, unfamiliar objects, people or other animals. A motor vehicle collision is not included.',
      'G.S. 99E-2(b) keeps liability possible where the person provided equipment or tack they knew or should have known was faulty and it proximately caused the harm, or provided the equine without reasonable and prudent efforts to determine the participant’s ability to engage safely or manage that equine.',
      'Liability also remains possible for willful or wanton disregard for the participant’s safety that proximately caused the harm, and under the products liability laws. The statute says it does not render a release, indemnification or acknowledgment of risk agreement ineffectual.'
    ],
    rows: [['Participant', 'Amateur or professional, whether or not a fee is paid.'], ['Equipment and horse', 'Condition of the tack; what was done to judge the rider’s ability.'], ['Conduct', 'Any claim of willful or wanton disregard for safety.'], ['Warning notice', 'The sign and contract wording required by G.S. 99E-3.']],
    question: 'Does the law protect a barn automatically?',
    answer: 'No. G.S. 99E-3 requires sponsors and professionals to post the statutory warning and include it in their written contracts, and failing to comply prevents them from invoking the immunity. G.S. 99E-2 also requires them to plead assumption of risk as a defense in a damages action.',
    source: NC + 'GS_99E-2.html', sourceLabel: 'N.C. Gen. Stat. 99E-2, liability'
  },
  {
    id: 'sc-waiver', change: CHANGE, match: /^do i need a liability waiver in south carolina\?$/i,
    lead: 'A liability waiver is a written agreement in which a participant accepts certain risks or gives up certain claims. In South Carolina it is separate from the equine activity statute, which has its own requirement: equine professionals and activity sponsors must put a specific warning notice on posted signs and in certain written contracts.',
    heading: 'What does South Carolina require in writing?',
    paragraphs: [
      'S.C. Code 47-9-730 requires a written contract entered into by an equine professional or activity sponsor to provide professional services, instruction, or rental of equipment, tack or an equine to contain the statutory warning notice in clearly readable print. A waiver that leaves the notice out does not meet that requirement.',
      'The same section requires signs carrying the notice on or near stables, corrals or arenas where activities are conducted, or once at the primary entrance to a riding trail the sponsor maintains or operates. The letters are black and at least one inch high.',
      'Section 47-9-730 does not say that a signed waiver is required, or what a private waiver will do in a dispute. Those questions turn on the wording, the parties and the facts, and are ones to put to a lawyer before relying on a form.'
    ],
    rows: [['Contract notice', 'The exact warning in 47-9-730(B), in clearly readable print.'], ['Signs', 'Black letters at least one inch high, where activities are conducted.'], ['Waiver wording', 'Who signed, which people and activities it names, and its date.'], ['Insurance', 'The full policy, its named insureds and exclusions.']],
    question: 'What happens if the notice is left out?',
    answer: 'Section 47-9-730(C) says that failure to comply with the warning sign and notice requirements prevents an equine activity sponsor or equine professional from invoking the immunity the article provides. That is a statutory consequence, separate from whatever a private waiver says.',
    source: SC, sourceLabel: 'S.C. Code Title 47, Chapter 9, Article 7'
  },
  {
    id: 'sc-sued-with-waiver', change: CHANGE, match: /^can i be sued in south carolina if i have a waiver\?$/i,
    lead: 'A signed waiver is a private agreement about risk; it does not stop someone from filing a claim. South Carolina also has an equine activity statute that protects sponsors and professionals from claims for injury resulting from inherent risks, and it lists situations where that protection does not apply.',
    heading: 'When does the statute’s protection not apply?',
    paragraphs: [
      'S.C. Code 47-9-720(B) keeps liability possible for a sponsor or professional who provided faulty equipment or tack they knew or should have known was faulty, or who provided the equine without reasonable and prudent efforts to determine the participant’s ability, based on the participant’s representations, to engage safely and manage that equine.',
      'It also reaches a dangerous latent condition on land or facilities in the person’s lawful possession and control, known or reasonably knowable, where warning signs were not conspicuously posted; willful or wanton disregard for safety that caused the injury; and intentionally injuring the participant.',
      'The article does not cover liability arising from owning, maintaining or using a motor vehicle, and it does not limit liability under the products liability laws. A sponsor or professional who does not meet the warning notice requirements of 47-9-730 cannot invoke the immunity at all.'
    ],
    rows: [['The claim', 'Whether the harm is said to come from an inherent risk or one of the exceptions.'], ['Warning notice', 'Signs posted and contract wording, as 47-9-730 requires.'], ['Condition of premises', 'What was known about hazards and what was posted.'], ['Waiver and insurance', 'The signed wording and the policy’s notice conditions.']],
    question: 'Should I rely on the waiver alone?',
    answer: 'No. Check the statutory warning, the facts against each exception and your insurance notice conditions as well as the signed form. Whether a particular waiver defeats a particular claim is a question for a lawyer who has read it and knows what happened.',
    source: SC, sourceLabel: 'S.C. Code Title 47, Chapter 9, Article 7'
  }
];
module.exports = { CHANGE, intents };
