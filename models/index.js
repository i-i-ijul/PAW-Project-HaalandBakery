'use strict';

const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const process = require('process');
const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const cfg = require(__dirname + '/../config/config.js');
const config = cfg[env] || cfg.development;
const db = {};

let sequelize;
if (config.use_env_variable) {
  sequelize = new Sequelize(process.env[config.use_env_variable], config);
} else {
  sequelize = new Sequelize(config.database, config.username, config.password, config);
}

fs
  .readdirSync(__dirname)
  .filter(file => {
    return (
      file.indexOf('.') !== 0 &&
      file !== basename &&
      file.slice(-3) === '.js' &&
      file.indexOf('.test.js') === -1
    );
  })
  
.forEach(file => {
    console.log(`Loading model: ${file}`);

    try {
        const modelFactory = require(path.join(__dirname, file));

        const model = modelFactory(sequelize, Sequelize.DataTypes);

        // Validasi hasil inisialisasi model
        if (!model || !model.name) {
            throw new Error(
                `File ${file} tidak mengembalikan model Sequelize yang valid.`
            );
        }

        db[model.name] = model;

        console.log(`Model berhasil dimuat: ${model.name}`);

    } catch (err) {
        console.error(`GAGAL MEMUAT MODEL: ${file}`);
        console.error(err.message);
        throw err;
    }
});


Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
