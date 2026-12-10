vi.mock('../../node_modules/groq-sdk/index.js', () => {
  console.error('FACTORY GROQ CALLED');
  return { Groq: class MockGroq {}, default: {} };
});

describe('groq path mock test', () => {
  it('checks', () => {
    const mod = require('groq-sdk');
    console.error('DEBUG mod =', mod);
    console.error('DEBUG mod.default typeof =', typeof mod.default);
  });
});
