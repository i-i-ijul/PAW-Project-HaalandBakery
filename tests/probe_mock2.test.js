vi.mock('groq-sdk', () => {
  console.error('FACTORY CALLED');
  return { Groq: class MockGroq {} };
});

describe('v mock probe', () => {
  it('checks', () => {
    const mod = require('groq-sdk');
    console.error('DEBUG mod default typeof =', typeof mod.default);
    console.error('DEBUG mod.Groq typeof =', typeof mod.Groq);
  });
});
