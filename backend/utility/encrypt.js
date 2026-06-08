// backend/utility/encryption.js
const CryptoJS = require('crypto-js');

const SECRET_KEY = process.env.ENCRYPTION_KEY;

const encryptPayload = (data) => {
  return CryptoJS.AES.encrypt(JSON.stringify(data), SECRET_KEY).toString();
};

const decryptPayload = (encryptedData) => {
  const bytes = CryptoJS.AES.decrypt(encryptedData, SECRET_KEY);
  return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
};

module.exports = { encryptPayload, decryptPayload };