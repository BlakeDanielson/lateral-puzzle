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

 ['small-roof','Change the scale','Testing an unstated size assumption',
  'Allow 10–15 minutes plus five minutes of reflection. Read the premise without gestures suggesting a full-size building. Draw two columns: what the words establish and what we pictured. Give each participant a turn before accepting a group solution. If the group stalls, reveal one canonical hint at a time.',
  ['Which word made you picture a full-size home?', 'What evidence ruled out demolition or unusual strength?', 'What question would distinguish a model from a full-size object?'],
  'After the reveal, draw the same room at two different scales. Label what changes in the drawing and what stays true about the layout. This drawing task is an extension, not evidence about the mystery.'],
 ['photograph','The person and the portrait','Distinguishing something from its representation',
  'Allow 5–10 minutes plus five minutes of discussion. Read the case exactly. Avoid describing the material of the subject before the group asks. Accept the general idea of a physical representation, then explain that the canonical solution is a statue. Do not invent a named historical person or location.',
  ['What did you assume was in front of the camera?', 'How can a portrait represent someone without photographing their body?', 'Which question helped separate a person from a representation?'],
  'Invite the group to list three ways to represent a person without that person being present: a drawing, a statue and a name, for example. Discuss what information each representation preserves or leaves out.'],
 ['ticket','The ticket has another job','Separating a purchase from its usual purpose',
  'Allow 10–15 minutes plus five minutes of reflection. Keep a visible list of things the woman does and does not do. If participants challenge the economics, explain that the story establishes she values the shorter walk; it does not specify a ticket price. Use a simple fictional station map only after the reveal.',
  ['What does the ticket allow besides riding?', 'Which assumption about why people buy tickets delayed us?', 'What further facts would we need to decide whether this was worthwhile in real life?'],
  'Draw a fictional station with two exits and a workplace. Compare a route through it with a route around it. This is a paper exercise, not advice to enter a real station or ignore its rules.'],
 ['race','Change the incentives','Separating the rider from the owner',
  'Allow 10–15 minutes plus five minutes of reflection. Write Rider A owns Horse A and Rider B owns Horse B on paper. Read the prize rule twice. After the group proposes a swap, use labeled paper tokens to trace why each rider now wants their mount to finish first. No physical race or animal activity is needed.',
  ['Does the prize follow the rider or the horse?', 'What changes after swapping, and what part of the rule stays the same?', 'Why does trying to win the riding race now help each owner win the prize?'],
  'Create a two-column before-and-after table showing who rides each horse and which horse each owner wants to finish last. Challenge the group to explain the solution without using the word trick.'],
];
export const sessionGuides=notes.map(([id,title,focus,run,reflection,extension])=>{
 const p=puzzles.find(p=>p.id===id);
 return {id,title,focus,run,reflection,extension,releasedAt:['small-roof','photograph','ticket','race'].includes(id)?'2026-12-01T07:00:00.000Z':'2026-11-29T07:00:00.000Z',puzzleTitle:p.title,premise:p.premise,solution:p.solution,facts:p.facts || [],hints:p.hints,minutes:p.minutes,
 note:'Facilitator pilot resource. Choose material suitable for your group. AI judgments can be wrong; the canonical facts govern the case. No learning outcomes have been measured.'};
});

export const availableGuides=(now=Date.now())=>sessionGuides.filter(g=>Date.parse(g.releasedAt)<=now);
