/** Whether someone is signed in on this device. It only chooses which button the public pages show: every protected page still asks the server. */
const KEY = 'masar-here';
export const isHere = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};
export const setHere = (on: boolean) => {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    /* private window */
  }
};
