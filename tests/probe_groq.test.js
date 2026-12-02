describe('groq probe', () => {
  it('logs groq-sdk module', () => {
    const mod = require('groq-sdk');
    console.log('keys =', Object.keys(mod));
    console.log('Groq typeof =', typeof mod.Groq);
    console.log('Groq name =', mod.Groq ? mod.Groq.name : 'undefined');
    expect(true).toBe(true);
  });
});
