// Backward-compatible controller facade.
// Existing tests or integrations can continue importing this module.
module.exports = {
  ...require('./productController'),
  ...require('./aiController'),
  ...require('./chatControllers')
};
