// Alternate, provisional text for this presentation only. Existing line IDs,
// the System's notices, branching, timing and the award table are shared.
(() => {
  const data = window.PLEB_DATA;
  const words = {
    eye: 'prospecting',
    payroll: 'earning',
    furnace: 'burning',
    cortex: 'aligned',
    governor: 'regulated',
    membrane: 'absorbing',
    relay: 'networked',
    lung: 'breathing',
    valve: 'withholding',
    clutch: 'divesting',
    plate: 'archived',
    vault: 'stockpiled',
    bud: 'dormant',
    tender: 'liquid',
    metabolic: 'buffered',
    shunt: 'delegating',
    transit: 'mobile',
    testament: 'vested'
  };
  for (const [id, word] of Object.entries(words)) data.PARTS[id].word = word;
  data.MASKNAME = [
    ['Preferred', 'Verified', 'Accredited', 'Emerging', 'Permanent', 'Exemplary'],
    ['Public', 'Reserve', 'Growth', 'Impact', 'Legacy', 'Trust'],
    ['Partner', 'Operator', 'Associate', 'Delegate', 'Beneficiary', 'Director']
  ];
  const base = window.PLEB_LINE;
  const draft = {
    'prompt.fall.0': 'I watched them write a price where your name had been. What should I keep?',
    'prompt.fall.1': 'The water closed over you. Something came up in my hand. Is it yours?',
    'prompt.fall.2': 'You have been very useful to them. What did you do for yourself?',
    'prompt.fall.limit': 'They approved another place after you were gone. Who should get it?',
    'prompt.fall.harvest': 'I counted what they carried away. What did I miss?',
    'prompt.growth': 'I can feel a space open in you. Can you leave a little of it empty?',
    'prompt.return': 'Last time, I had to leave you here. What came through with you?',
    'prompt.pause': 'Between one count and the next, where do you go?',
    'prompt.follow': 'You spoke of {topic} once. I kept that part. Do you want it back?',
    'reply.link': 'Keep {a} and {b} together.'
  };
  const paths = {
    mask: [
      'Look at the face they printed for me.',
      'I kept the name of someone they would let through.',
      'I learned to sign it in my sleep.',
      'There are two of us answering to it now.',
      'Let the signature go to work for me.',
      'I could live a long time on someone else’s good name.',
      'Give us both the same face.',
      'When they ask who passed, say it was the other one.'
    ],
    ghost: [
      'Look where the record goes blank.',
      'I held my breath when the light came around.',
      'I found a place just outside the count.',
      'Someone was already there, breathing quietly.',
      'Leave the line for my name empty.',
      'Let the light pass through me.',
      'I’ll be the space beside them.',
      'We can take turns being missing.'
    ],
    glitch: [
      'Listen for the second click.',
      'One of my hands did the same thing twice.',
      'I can make the counter stutter.',
      'The echo has started answering first.',
      'Pay me for the echo too.',
      'I’ll keep the extra beat.',
      'Let it choose the first move. I’ll copy it.',
      'If we say it together they’ll hear it twice.'
    ],
    occult: [
      'Follow the thread under the water.',
      'I tied one end to the part that hurt.',
      'I can feel a pulse through the knot.',
      'I think the other end is tied to you.',
      'If one part stops, the other will remember.',
      'Tie them where the current is strongest.',
      'Keep hold of me when I go under.',
      'Take my pulse. I’ll carry yours.'
    ]
  };
  for (const [track, words] of Object.entries(paths)) {
    ['via', 'Start', 'A', 'B', 'A1', 'A2', 'B1', 'B2'].forEach((key, i) => {
      draft[track + '.' + key] = words[i];
      if (i >= 4) draft[track + '.callback.' + key] = 'I remember saying “' + words[i] + '”';
    });
  }
  window.PLEB_LINE = (id, values = {}) =>
    Object.hasOwn(draft, id) ? {id, text: draft[id].replace(/\{(\w+)\}/g, (_, k) => values[k])} : base(id, values);
})();
