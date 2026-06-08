// import CryptoJS from 'crypto-js';

// // VITE syntax for environment variables
// const SECRET_KEY = import.meta.env.VITE_ENCRYPTION_KEY;

// export const decryptData = (encryptedData) => {
//   if (!SECRET_KEY) {
//     console.error("Encryption key is missing!");
//     return null;
//   }
//   try {
//     const bytes = CryptoJS.AES.decrypt(encryptedData, SECRET_KEY);
//     const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
//     return JSON.parse(decryptedString);
//   } catch (error) {
//     console.error("Decryption failed:", error);
//     return null;
//   }
// };
import CryptoJS from 'crypto-js';

// Ensure this matches your .env
const SECRET_KEY = import.meta.env.VITE_ENCRYPTION_KEY; 

export const decryptData = (encryptedData) => {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, SECRET_KEY);
    return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
  } catch (error) {
    return null;
  }
};

export const encryptData = (data) => {
  return CryptoJS.AES.encrypt(JSON.stringify(data), SECRET_KEY).toString();
};