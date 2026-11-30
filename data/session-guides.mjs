import {puzzles} from '../puzzles.mjs';
const notes=[
 ['wet-street','What changed between the two moments?','Continuity and hidden purpose',
  'Ask the group to keep two lists on paper: observations stated in the premise, and assumptions they have added. Allow 10–15 minutes for questions and five minutes for reflection.',
  ['What jobs might require the scene to stay the same?', 'Which detail told us that ordinary street maintenance was not the whole explanation?','How did separating observation from assumption change your questions?'],
  'After solving, invite the group to storyboard three shots of a rainy street. Identify two continuity errors that could happen if the weather changes. This is a creative extension, not part of the puzzle answer.'],
 ['finish-line','Who was actually faster?','Comparing the right measurement',
  'Allow 10–15 minutes. Give each learner a turn to ask one yes-or-no question. Record what the group knows about crossing order separately from what it knows about elapsed time.',
  ['What did crossing the line first prove, and what did it not prove?','What starting information did we need?','Where else can comparing end points give a misleading result?'],
  'After solving, make two imaginary start and finish times. Calculate durations and check whether finishing later can still mean a faster ride. Do not present invented times as canonical puzzle facts.'],
 ['quiet-bid','A bid without a word','Recognizing an assumed rule',
  'Allow 5–10 minutes. Read the premise exactly. Invite learners to mark which ways of bidding have been excluded, and which have not.',
  ['What picture of an auction did you imagine first?','Which assumption limited the questions we asked?','Could the same goal be reached through another communication method?'],
  'After solving, run a pretend silent auction with paper slips and fictional points. Compare how bids are communicated with an auction conducted aloud. Use no real money.'],
 ['back-cover','Where does a story begin?','Perspective and reading conventions',
  'Allow 10–15 minutes. Establish that different reading conventions are equally valid. The mystery concerns the friend’s expectation, not a defective book or a mistaken reader.',
  ['Whose perspective shaped the word back?','What facts tell us the reader is following the correct order?','Can you think of a familiar convention that changes between contexts?'],
  'After solving, compare the cover and reading direction of books printed in different languages using appropriate examples. Do not claim that every script or publication follows one universal layout.'],
];
export const sessionGuides=notes.map(([id,title,focus,run,reflection,extension])=>{
 const p=puzzles.find(p=>p.id===id);
 return {id,title,focus,run,reflection,extension,puzzleTitle:p.title,premise:p.premise,solution:p.solution,facts:p.facts,hints:p.hints,minutes:p.minutes,
 note:'Facilitator pilot resource. Choose material suitable for your group. AI judgments can be wrong; the canonical facts govern the case. No learning outcomes have been measured.'};
});
