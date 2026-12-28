// The browser version is only for checking screens during development.
export const kv = {
  all: (): [string, string][] => Object.keys(localStorage).map((k) => [k, localStorage.getItem(k) ?? '']),
  set: (key: string, value: string) => localStorage.setItem(key, value),
  remove: (key: string) => localStorage.removeItem(key),
  clear: () => localStorage.clear(),
};
