vi.mock('./support/example-mock.js', () => {
  return { greet: () => 'MOCKED GREETING OVERRIDE', flag: false };
});

describe('relative path mock test', () => {
  it('checks', () => {
    const mod = require('./support/example-mock.js');
    console.error('DEBUG mod.greet =', mod.greet());
    console.error('DEBUG mod.flag =', mod.flag);
  });
});
