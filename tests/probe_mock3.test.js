vi.mock('path', () => ({
  join: () => 'MOCKED_PATH',
}));

describe('path mock test', () => {
  it('checks path join', () => {
    const path = require('path');
    console.error('DEBUG path.join =', path.join('/a', 'b'));
  });
});
