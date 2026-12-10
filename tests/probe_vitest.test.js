describe('vitest probe', () => {
  it('logs vi availability', () => {
    console.error('DEBUG vi =', typeof vi);
    console.error('DEBUG vi.mock =', typeof vi.mock);
    console.error('DEBUG vi.isMock =', typeof vi.isMock);
  });
});
