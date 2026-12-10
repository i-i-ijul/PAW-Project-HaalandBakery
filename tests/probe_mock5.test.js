vi.mock('dotenv', () => {
  return { config: () => ({ parsed: { TEST_MOCKED: true } }) };
});

describe('dotenv mock test', () => {
  it('checks dotenv config', () => {
    const dotenv = require('dotenv');
    console.error('DEBUG dotenv =', dotenv);
  });
});
