/** Text for states that real content does not reach yet. It says that it is a sample. */
export const sampleProject = {
  summary: 'Sample summary. One sentence that says what was built and who it helped.',
  result: 'Sample result. One line about what changed.',
  role: 'Sample role. What was owned, and who else was on it.',
  decision: 'Sample decision. What was chosen, and why.',
  tools: ['Flow', 'Apex', 'Platform Events'],
};

export const sampleDecision = {
  question: 'Sample question that had to be answered?',
  fields: [
    { label: 'What I chose', value: 'Sample choice.' },
    { label: 'Why', value: 'Sample reason, in one or two sentences.' },
    { label: 'What it cost', value: 'Sample trade-off.' },
    { label: 'What it changed', value: undefined },
  ],
};

export const sampleFacts = [
  { label: 'Domain', value: 'Sample domain' },
  { label: 'My role', value: 'Sample role' },
  { label: 'Team', value: 'Sample team' },
  { label: 'Timeline', value: 'Sample dates' },
  { label: 'Built with', value: 'Flow, Apex, Platform Events' },
];
