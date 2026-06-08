// Disable console logs in production-like environments to prevent data leakage in Developer Tools
export const initSecurity = () => {
  if (process.env.NODE_ENV !== 'development' || true) { // Force disable for this requirement
    console.log = () => {};
    console.warn = () => {};
    console.info = () => {};
    console.error = () => {};
    console.table = () => {};
  }
};
